import React, { useState, useRef, useEffect } from 'react';
import { api } from '../api';
import type { ChatMessage, ChatStep } from '../api';
import { useToast } from './Toast';

interface AIChatProps {
  selectedChatContext: string;
  setSelectedChatContext: (context: string) => void;
}

export const AIChat: React.FC<AIChatProps> = ({ selectedChatContext, setSelectedChatContext }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'assistant',
      message: 'Hello! I can help triage incidents, summarize logs, route issues, and draft next-step responses. Paste context or upload a file to get started.',
      timestamp: new Date().toISOString()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [activeSteps, setActiveSteps] = useState<ChatStep[]>([]);
  const [streamingMessage, setStreamingMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<{ name: string; size: string } | null>(null);
  const [ticketComposerMessageId, setTicketComposerMessageId] = useState<string | null>(null);
  const [ticketDraft, setTicketDraft] = useState({
    title: '',
    classification: '',
    severity: 'high' as 'critical' | 'high' | 'medium' | 'low',
    service: '',
    summary: '',
    rootCause: '',
    resolution: '',
    assignedTo: ''
  });
  const [creatingTicket, setCreatingTicket] = useState(false);

  const { showToast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingMessage, activeSteps]);

  // Handle triggered context from dashboard
  useEffect(() => {
    if (selectedChatContext) {
      setInputValue(selectedChatContext);
      setSelectedChatContext(''); // clear it
    }
  }, [selectedChatContext]);

  // Handle file select
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const sizeStr = file.size > 1024 * 1024 
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` 
        : `${(file.size / 1024).toFixed(0)} KB`;
      setUploadedFile({ name: file.name, size: sizeStr });
      showToast(`Log file loaded: ${file.name}`, 'info');
    }
  };

  const removeFile = () => {
    setUploadedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Submit query
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() && !uploadedFile) return;

    const userText = inputValue;
    const currentFile = uploadedFile;

    // 1. Add User Message
    const userMsg: ChatMessage = {
      id: `USER-${Date.now()}`,
      sender: 'user',
      message: userText || `Triggered log analysis for uploaded file: ${currentFile?.name}`,
      timestamp: new Date().toISOString(),
      fileName: currentFile?.name,
      fileSize: currentFile?.size
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setUploadedFile(null);
    setLoading(true);

    try {
      // Stream Response
      await api.sendChatQuery(
        userText || `Log diagnostics check for file ${currentFile?.name}`,
        (steps) => {
          setActiveSteps(steps);
        },
        (partialText) => {
          setStreamingMessage(partialText);
        }
      );

      // Once streaming completes, grab finalized API result
      const finalizedResponse = await api.sendChatQuery(
        userText || `Log diagnostics check for file ${currentFile?.name}`,
        () => {},
        () => {}
      );

      setMessages((prev) => [...prev, finalizedResponse]);
      showToast('Triage assessment generated successfully.', 'success');
    } catch (err) {
      showToast('Failed to analyze log content.', 'error');
    } finally {
      setLoading(false);
      setStreamingMessage('');
      setActiveSteps([]);
    }
  };

  // Action: Prepare a polished ticket composer from the assistant response
  const openTicketComposer = (messageId: string, card: any) => {
    setTicketComposerMessageId(messageId);
    setTicketDraft({
      title: `${card.classification || 'Incident'}: ${card.summary || 'New triage insight'}`.slice(0, 90),
      classification: card.classification || 'Unclassified',
      severity: card.confidence > 90 ? 'critical' : card.confidence > 75 ? 'high' : 'medium',
      service: card.sources?.[0]?.toLowerCase().includes('kb') ? 'knowledge-base' : 'ai-ops',
      summary: card.summary || '',
      rootCause: card.rootCause || '',
      resolution: card.resolution || '',
      assignedTo: 'AI Copilot'
    });
  };

  const openBlankTicketComposer = () => {
    setTicketComposerMessageId('new-raise-ticket');
    setTicketDraft({
      title: '',
      classification: '',
      severity: 'high',
      service: '',
      summary: '',
      rootCause: '',
      resolution: '',
      assignedTo: 'AI Copilot'
    });
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketDraft.title.trim() || !ticketDraft.summary.trim()) {
      showToast('Please add a title and summary before creating the ticket.', 'warning');
      return;
    }

    setCreatingTicket(true);
    try {
      await api.createTicket({
        title: ticketDraft.title,
        severity: ticketDraft.severity,
        status: 'open',
        service: ticketDraft.service || 'ai-ops',
        description: ticketDraft.summary,
        summary: ticketDraft.summary,
        rootCause: ticketDraft.rootCause,
        resolution: ticketDraft.resolution,
        confidence: 92,
        logsAnalyzed: 'Chat_Analysis_Stream.log',
        assignedTo: ticketDraft.assignedTo || 'AI Copilot'
      });
      showToast('Incident ticket created from chat insight.', 'success');
      setTicketComposerMessageId(null);
    } catch (err) {
      showToast('Failed to create ticket.', 'error');
    } finally {
      setCreatingTicket(false);
    }
  };

  // Action: Copy Response Card
  const handleCopyCard = (card: any) => {
    const text = `Classification: ${card.classification}
Summary: ${card.summary}
Root Cause: ${card.rootCause}
Suggested Resolution: ${card.resolution}
Confidence: ${card.confidence}%`;
    navigator.clipboard.writeText(text);
    showToast('Triage results copied to clipboard.', 'success');
  };

  return (
    <div className="chat-container animate-fade-in">
      {/* Messages area */}
      <div className="chat-messages-area">
        {messages.map((msg) => (
          <div key={msg.id} className={`message-bubble-wrapper ${msg.sender}`}>
            <div className={`message-avatar ${msg.sender}`}>
              {msg.sender === 'user' ? 'U' : 'AI'}
            </div>
            <div className="message-content-wrapper">
              <div className="message-bubble">
                {msg.fileName && (
                  <div className="attached-file-chip">
                    <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span>{msg.fileName} ({msg.fileSize})</span>
                  </div>
                )}
                <p className="msg-text">{msg.message}</p>
              </div>

              {/* Response Card details (if assistant generated) */}
              {msg.responseCard && (
                <div className="card response-card-widget animate-slide-in">
                  <div className="response-card-header">
                    <h4>Triage Analysis Card</h4>
                    <span className={`badge badge-${msg.responseCard.confidence > 90 ? 'critical' : 'high'}`}>
                      {msg.responseCard.confidence}% Confidence
                    </span>
                  </div>

                  <div className="card-detail-field">
                    <span className="field-label">Classification</span>
                    <span className="field-val highlight-field">{msg.responseCard.classification}</span>
                  </div>

                  <div className="card-detail-field">
                    <span className="field-label">Problem Summary</span>
                    <span className="field-val">{msg.responseCard.summary}</span>
                  </div>

                  <div className="card-detail-field">
                    <span className="field-label">Root Cause Analysis</span>
                    <span className="field-val">{msg.responseCard.rootCause}</span>
                  </div>

                  <div className="card-detail-field">
                    <span className="field-label">Suggested Resolution</span>
                    <span className="field-val code-block">{msg.responseCard.resolution}</span>
                  </div>

                  {msg.responseCard.sources.length > 0 && (
                    <div className="card-detail-field">
                      <span className="field-label">Correlated References</span>
                      <div className="sources-list">
                        {msg.responseCard.sources.map((s, i) => (
                          <span key={i} className="source-tag">{s}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions buttons */}
                  <div className="response-actions">
                    <button className="btn-secondary" onClick={() => handleCopyCard(msg.responseCard)}>
                      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                      Copy
                    </button>
                    <button className="btn-primary" onClick={() => openTicketComposer(msg.id, msg.responseCard)}>
                      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Create Ticket
                    </button>
                  </div>

                  {ticketComposerMessageId === msg.id && (
                    <form className="ticket-composer-card" onSubmit={handleCreateTicket}>
                      <div className="composer-header">
                        <div>
                          <h5>Create incident ticket</h5>
                          <p>Turn this classification into a tracked incident with a polished handoff.</p>
                        </div>
                        <button type="button" className="btn-ghost close-composer" onClick={() => setTicketComposerMessageId(null)}>✕</button>
                      </div>

                      <div className="composer-grid">
                        <label className="composer-field full">
                          <span>Title</span>
                          <input
                            value={ticketDraft.title}
                            onChange={(e) => setTicketDraft((prev) => ({ ...prev, title: e.target.value }))}
                            placeholder="Incident title"
                          />
                        </label>
                        <label className="composer-field">
                          <span>Classification</span>
                          <input
                            value={ticketDraft.classification}
                            onChange={(e) => setTicketDraft((prev) => ({ ...prev, classification: e.target.value }))}
                            placeholder="e.g. Authentication issue"
                          />
                        </label>
                        <label className="composer-field">
                          <span>Severity</span>
                          <select
                            value={ticketDraft.severity}
                            onChange={(e) => setTicketDraft((prev) => ({ ...prev, severity: e.target.value as 'critical' | 'high' | 'medium' | 'low' }))}
                          >
                            <option value="critical">Critical</option>
                            <option value="high">High</option>
                            <option value="medium">Medium</option>
                            <option value="low">Low</option>
                          </select>
                        </label>
                        <label className="composer-field">
                          <span>Service</span>
                          <input
                            value={ticketDraft.service}
                            onChange={(e) => setTicketDraft((prev) => ({ ...prev, service: e.target.value }))}
                            placeholder="service-name"
                          />
                        </label>
                        <label className="composer-field full">
                          <span>Summary</span>
                          <textarea
                            value={ticketDraft.summary}
                            onChange={(e) => setTicketDraft((prev) => ({ ...prev, summary: e.target.value }))}
                            rows={3}
                            placeholder="Summarize the issue and impact"
                          />
                        </label>
                        <label className="composer-field full">
                          <span>Root cause</span>
                          <textarea
                            value={ticketDraft.rootCause}
                            onChange={(e) => setTicketDraft((prev) => ({ ...prev, rootCause: e.target.value }))}
                            rows={2}
                            placeholder="Capture the likely cause"
                          />
                        </label>
                        <label className="composer-field full">
                          <span>Suggested resolution</span>
                          <textarea
                            value={ticketDraft.resolution}
                            onChange={(e) => setTicketDraft((prev) => ({ ...prev, resolution: e.target.value }))}
                            rows={2}
                            placeholder="Draft the first response or fix"
                          />
                        </label>
                      </div>

                      <div className="composer-actions">
                        <button type="button" className="btn-secondary" onClick={() => setTicketComposerMessageId(null)}>
                          Cancel
                        </button>
                        <button type="submit" className="btn-primary" disabled={creatingTicket}>
                          {creatingTicket ? 'Creating...' : 'Save Ticket'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Loading / Streaming indicators */}
        {loading && (
          <div className="message-bubble-wrapper assistant animate-fade-in">
            <div className="message-avatar assistant">AI</div>
            <div className="message-content-wrapper">
              {/* Step indicator tracker */}
              {activeSteps.length > 0 && (
                <div className="card chat-steps-tracker">
                  <h5>AI Triage Progress Steps</h5>
                  <div className="steps-list">
                    {activeSteps.map((step, idx) => (
                      <div key={idx} className={`step-item ${step.status}`}>
                        <span className="step-bullet">
                          {step.status === 'done' && '✓'}
                          {step.status === 'running' && <span className="spinner animate-spin"></span>}
                          {step.status === 'pending' && '•'}
                        </span>
                        <span className="step-label">{step.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Partial text streaming */}
              {streamingMessage && (
                <div className="message-bubble">
                  <p className="msg-text">{streamingMessage}</p>
                </div>
              )}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {ticketComposerMessageId === 'new-raise-ticket' && (
        <form className="ticket-composer-card composer-inline" onSubmit={handleCreateTicket}>
          <div className="composer-header">
            <div>
              <h5>New raise ticket</h5>
              <p>Create a fresh incident ticket directly from the chat workspace.</p>
            </div>
            <button type="button" className="btn-ghost close-composer" onClick={() => setTicketComposerMessageId(null)}>✕</button>
          </div>

          <div className="composer-grid">
            <label className="composer-field full">
              <span>Title</span>
              <input
                value={ticketDraft.title}
                onChange={(e) => setTicketDraft((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Incident title"
              />
            </label>
            <label className="composer-field">
              <span>Classification</span>
              <input
                value={ticketDraft.classification}
                onChange={(e) => setTicketDraft((prev) => ({ ...prev, classification: e.target.value }))}
                placeholder="e.g. Authentication issue"
              />
            </label>
            <label className="composer-field">
              <span>Severity</span>
              <select
                value={ticketDraft.severity}
                onChange={(e) => setTicketDraft((prev) => ({ ...prev, severity: e.target.value as 'critical' | 'high' | 'medium' | 'low' }))}
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>
            <label className="composer-field">
              <span>Service</span>
              <input
                value={ticketDraft.service}
                onChange={(e) => setTicketDraft((prev) => ({ ...prev, service: e.target.value }))}
                placeholder="service-name"
              />
            </label>
            <label className="composer-field full">
              <span>Summary</span>
              <textarea
                value={ticketDraft.summary}
                onChange={(e) => setTicketDraft((prev) => ({ ...prev, summary: e.target.value }))}
                rows={3}
                placeholder="Summarize the issue and impact"
              />
            </label>
            <label className="composer-field full">
              <span>Root cause</span>
              <textarea
                value={ticketDraft.rootCause}
                onChange={(e) => setTicketDraft((prev) => ({ ...prev, rootCause: e.target.value }))}
                rows={2}
                placeholder="Capture the likely cause"
              />
            </label>
            <label className="composer-field full">
              <span>Suggested resolution</span>
              <textarea
                value={ticketDraft.resolution}
                onChange={(e) => setTicketDraft((prev) => ({ ...prev, resolution: e.target.value }))}
                rows={2}
                placeholder="Draft the first response or fix"
              />
            </label>
          </div>

          <div className="composer-actions">
            <button type="button" className="btn-secondary" onClick={() => setTicketComposerMessageId(null)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={creatingTicket}>
              {creatingTicket ? 'Creating...' : 'Save Ticket'}
            </button>
          </div>
        </form>
      )}

      {/* Input panel & Uploader */}
      <form className="chat-input-panel glass-panel" onSubmit={handleSubmit}>
        {/* Uploaded File Chip */}
        {uploadedFile && (
          <div className="file-preview-strip">
            <div className="file-badge">
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>{uploadedFile.name} ({uploadedFile.size})</span>
              <button type="button" className="remove-file-btn" onClick={removeFile}>×</button>
            </div>
          </div>
        )}

        <div className="input-row">
          <button
            type="button"
            className="btn-ghost upload-trigger"
            onClick={() => fileInputRef.current?.click()}
            title="Upload log file"
          >
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".log,.txt,.json,.zip"
            style={{ display: 'none' }}
          />

          <input
            type="text"
            placeholder="Ask about the incident, paste logs, or describe what happened..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={loading}
          />

          <button
            type="button"
            className="btn-secondary new-ticket-btn"
            onClick={openBlankTicketComposer}
          >
            New Raise Ticket
          </button>

          <button type="submit" className="btn-primary send-btn" disabled={loading || (!inputValue.trim() && !uploadedFile)}>
            {loading ? (
              <span className="spinner animate-spin" style={{ width: '16px', height: '16px' }}></span>
            ) : (
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            )}
          </button>
        </div>
      </form>

      <style>{`
        .chat-container {
          flex: 1;
          display: flex;
          flex-direction: column;
          height: calc(100vh - var(--navbar-height));
          position: relative;
          background-color: var(--bg-app);
          overflow: hidden;
        }

        .chat-messages-area {
          flex: 1;
          padding: 2rem;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .message-bubble-wrapper {
          display: flex;
          gap: 12px;
          max-width: 80%;
        }

        .message-bubble-wrapper.user {
          align-self: flex-end;
          flex-direction: row-reverse;
        }

        .message-bubble-wrapper.assistant {
          align-self: flex-start;
        }

        .message-avatar {
          width: 32px;
          height: 32px;
          border-radius: var(--radius-full);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.8rem;
          font-weight: 700;
          color: white;
          flex-shrink: 0;
        }

        .message-avatar.user {
          background-color: var(--secondary);
        }

        .message-avatar.assistant {
          background-color: var(--primary);
        }

        .message-content-wrapper {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .message-bubble {
          padding: 12px 16px;
          border-radius: var(--radius-md);
          background: linear-gradient(135deg, var(--glass-bg) 0%, rgba(255, 255, 255, 0.05) 100%);
          border: 1px solid var(--glass-border);
          box-shadow: 0 10px 30px rgba(2, 8, 23, 0.2);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
        }

        .message-bubble-wrapper.user .message-bubble {
          background-color: var(--primary);
          color: var(--text-inverse);
          border: none;
        }

        .msg-text {
          font-size: 0.9rem;
          line-height: 1.5;
        }

        .attached-file-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 8px;
          border-radius: var(--radius-sm);
          background-color: rgba(255, 255, 255, 0.15);
          font-size: 0.75rem;
          margin-bottom: 8px;
          color: var(--text-inverse);
          font-weight: 600;
        }

        /* Steps tracker */
        .chat-steps-tracker {
          width: 380px;
          padding: 16px;
        }

        .chat-steps-tracker h5 {
          font-size: 0.8rem;
          font-weight: 600;
          margin-bottom: 10px;
          color: var(--text-muted);
          text-transform: uppercase;
        }

        .steps-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .step-item {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 0.8rem;
          color: var(--text-muted);
        }

        .step-item.done {
          color: var(--sev-low);
        }

        .step-item.running {
          color: var(--primary);
          font-weight: 600;
        }

        .step-bullet {
          font-weight: 700;
        }

        .spinner {
          display: inline-block;
          width: 10px;
          height: 10px;
          border: 2px solid currentColor;
          border-right-color: transparent;
          border-radius: 50%;
        }

        /* Response Card inside Chat */
        .response-card-widget {
          width: 500px;
          padding: 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 12px;
          border-left: 4px solid var(--primary);
          background: linear-gradient(135deg, var(--glass-bg) 0%, rgba(255, 255, 255, 0.04) 100%);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          box-shadow: 0 16px 40px rgba(2, 8, 23, 0.2);
        }

        .ticket-composer-card {
          padding: 1rem;
          border-radius: var(--radius-lg);
          display: flex;
          flex-direction: column;
          gap: 0.8rem;
          border-left: 4px solid var(--secondary);
          background: linear-gradient(135deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.06) 100%);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
        }

        .composer-inline {
          margin: 0 2rem 1rem;
          box-shadow: 0 16px 40px rgba(2, 8, 23, 0.2);
        }

        .composer-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 0.75rem;
        }

        .composer-header h5 {
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--text-main);
        }

        .composer-header p {
          font-size: 0.75rem;
          color: var(--text-muted);
          margin-top: 2px;
        }

        .composer-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.75rem;
        }

        .composer-field {
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
          font-size: 0.7rem;
          font-weight: 700;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .composer-field.full {
          grid-column: 1 / -1;
        }

        .composer-field input,
        .composer-field select,
        .composer-field textarea {
          width: 100%;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.12);
        }

        .composer-field textarea {
          min-height: 72px;
          resize: vertical;
        }

        .composer-actions {
          display: flex;
          justify-content: flex-end;
          gap: 0.6rem;
        }

        .close-composer {
          padding: 0.2rem 0.45rem;
        }

        .new-ticket-btn {
          white-space: nowrap;
          padding: 0.6rem 0.9rem;
          border-radius: var(--radius-full);
        }

        @media (max-width: 600px) {
          .response-card-widget { width: 100%; }
          .chat-steps-tracker { width: 100%; }
          .composer-grid { grid-template-columns: 1fr; }
          .composer-actions { flex-direction: column-reverse; }
          .composer-actions button { width: 100%; }
        }

        .response-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 4px;
        }

        .response-card-header h4 {
          font-size: 0.95rem;
          font-weight: 700;
        }

        .card-detail-field {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .field-label {
          font-size: 0.7rem;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .field-val {
          font-size: 0.85rem;
          color: var(--text-main);
          line-height: 1.4;
        }

        .highlight-field {
          font-weight: 600;
          color: var(--primary);
        }

        .code-block {
          background-color: var(--bg-input);
          border: 1px solid var(--border-color);
          padding: 6px 10px;
          border-radius: var(--radius-sm);
          font-family: var(--font-mono);
          font-size: 0.75rem;
        }

        .sources-list {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }

        .source-tag {
          font-size: 0.7rem;
          font-weight: 600;
          color: var(--text-muted);
          background-color: var(--bg-input);
          border: 1px solid var(--border-color);
          padding: 2px 6px;
          border-radius: var(--radius-xs);
        }

        .response-actions {
          display: flex;
          gap: 10px;
          margin-top: 6px;
        }

        .response-actions button {
          font-size: 0.75rem;
          padding: 8px 12px;
        }

        /* Chat inputs */
        .chat-input-panel {
          padding: 1rem 2rem;
          border-top: 1px solid var(--border-color);
          background-color: var(--bg-sidebar);
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .file-preview-strip {
          display: flex;
        }

        .file-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          background-color: var(--bg-input);
          border: 1px solid var(--border-color);
          padding: 4px 10px;
          border-radius: var(--radius-full);
          font-size: 0.75rem;
          font-weight: 500;
        }

        .remove-file-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          font-size: 1rem;
          font-weight: 700;
          padding: 0 4px;
        }

        .remove-file-btn:hover {
          color: var(--sev-critical);
        }

        .input-row {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .input-row input[type='text'] {
          flex: 1;
          border-radius: var(--radius-full);
          background-color: var(--bg-input);
          padding: 10px 1.5rem;
          border-color: var(--border-color);
        }

        .upload-trigger {
          padding: 10px;
          border-radius: var(--radius-full);
        }

        .send-btn {
          padding: 10px;
          border-radius: var(--radius-full);
          width: 40px;
          height: 40px;
        }
      `}</style>
    </div>
  );
};
