import React, { useState, useEffect } from 'react';
import { api } from '../api';
import type { TriagedTicket, ChatStep } from '../api';
import { useToast } from './Toast';

interface BatchTriageProps {
  setActivePage: (page: any) => void;
  setSelectedTicketId: (id: string) => void;
}

export const BatchTriage: React.FC<BatchTriageProps> = ({ setActivePage, setSelectedTicketId }) => {
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeSteps, setActiveSteps] = useState<ChatStep[]>([]);
  const [triageResults, setTriageResults] = useState<TriagedTicket[]>([]);
  const [promotedIndexList, setPromotedIndexList] = useState<number[]>([]);
  const [promotedTickets, setPromotedTickets] = useState<{ [key: number]: string }>({});
  
  // Custom API key override for this session
  const [sessionApiKey, setSessionApiKey] = useState('');
  const [hasStoredKey, setHasStoredKey] = useState(false);

  const { showToast } = useToast();

  useEffect(() => {
    // Check if Gemini key exists in settings
    const checkKey = async () => {
      try {
        const settings = await api.getSettings();
        if (settings.geminiApiKey && settings.geminiApiKey.trim() !== '') {
          setHasStoredKey(true);
        }
      } catch (err) {
        console.error(err);
      }
    };
    checkKey();
  }, []);

  const loadMockBatch = () => {
    const mockBatch = `INCIDENT 1: Leak of Credentials
AWS Production Access Key Leak detected! An engineer accidentally pushed code to a public GitHub repository. The commit contains the active AWS credentials:
Access Key ID: AKIAIOSFODNN7EXAMPLE
Secret Access Key: wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
We need immediate rotation and auditing of any access logs.
---
INCIDENT 2: Suspicious Admin MFA Access
SecOps system flagged successful login anomaly for user admin@enterprise.com from host IP 185.220.101.44 (Tor exit node in Russia) immediately following a login from New York within 12 seconds. MFA was successfully bypassed using a session hijack cookie.
---
INCIDENT 3: Website Layout Glitch
The payment checkout button on Safari mobile is cut off in portrait view. Users cannot press the checkout container when their browser zoom is set to 120%. Alignment padding needs fixing.`;
    setInputText(mockBatch);
    showToast('Loaded 3 test incidents (2 security-sensitive, 1 standard).', 'info');
  };

  const handleTriage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) {
      showToast('Please enter one or more incident descriptions.', 'warning');
      return;
    }

    // Split text by "---" delimiter or double newlines if no "---" is found
    let incidents = inputText.split('---').map(item => item.trim()).filter(Boolean);
    if (incidents.length === 1) {
      incidents = inputText.split('\n\n').map(item => item.trim()).filter(Boolean);
    }

    if (incidents.length === 0) {
      showToast('Could not extract any tickets from your input.', 'warning');
      return;
    }

    setLoading(true);
    setTriageResults([]);
    setPromotedIndexList([]);
    
    try {
      const results = await api.triageBatch(incidents, sessionApiKey, (steps) => {
        setActiveSteps(steps);
      });
      setTriageResults(results);
      showToast(`Successfully triaged ${results.length} incidents.`, 'success');
    } catch (err) {
      showToast('Triage failed. Check settings and API parameters.', 'error');
    } finally {
      setLoading(false);
      setActiveSteps([]);
    }
  };

  const handlePromote = async (item: TriagedTicket, idx: number) => {
    try {
      const newTicket = await api.createTicket({
        title: `${item.classification}: ${item.description.split('\n')[0].substring(0, 50)}...`,
        severity: item.urgency,
        status: 'open',
        service: item.routingDestination.toLowerCase().includes('security') ? 'security-gateway' : 'app-service',
        description: item.description,
        summary: item.reasoning,
        rootCause: `Detected via automated keyword/LLM triage. Flagged security sensitive: ${item.isSecuritySensitive ? 'YES' : 'NO'}.`,
        resolution: item.suggestedFirstResponse,
        confidence: item.confidence,
        logsAnalyzed: 'Batch_Upload_Stream.txt',
        assignedTo: item.routingDestination
      });

      setPromotedTickets(prev => ({ ...prev, [idx]: newTicket.id }));
      setPromotedIndexList(prev => [...prev, idx]);
      showToast(`Incident promoted! Created ticket ${newTicket.id}.`, 'success');
    } catch (err) {
      showToast('Failed to promote ticket.', 'error');
    }
  };

  const handleCopyResponse = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast('Suggested response copied to clipboard.', 'success');
  };

  return (
    <div className="batch-triage-page page-container animate-fade-in">
      <div className="grid-cols-3 gap-lg">
        {/* Left Side: Paste Panel */}
        <div className="card batch-input-card grid-span-1" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3>Reviewer Paste Console</h3>
          <p className="text-muted" style={{ fontSize: '0.8rem' }}>
            Paste one or more raw incident descriptions. Separate different tickets using a triple-dash (<code>---</code>) divider or double blank lines.
          </p>

          <form onSubmit={handleTriage} style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
            <textarea
              placeholder="Paste incident ticket descriptions here...&#10;&#10;Incident #1 description&#10;---&#10;Incident #2 description"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              rows={12}
              style={{ width: '100%', resize: 'vertical', minHeight: '220px', flex: 1, fontFamily: 'var(--font-sans)', fontSize: '0.85rem' }}
              disabled={loading}
              required
            />

            {/* Session API Key Override option */}
            <div className="session-api-key-group" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px', marginTop: '4px' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                Temp Gemini API Key Override (Optional)
              </label>
              <input
                type="password"
                placeholder={hasStoredKey ? 'Using stored settings key...' : 'Enter Gemini key for live LLM calls...'}
                value={sessionApiKey}
                onChange={(e) => setSessionApiKey(e.target.value)}
                style={{ width: '100%', fontSize: '0.8rem' }}
                disabled={loading}
              />
              <span className="input-helper-text" style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
                {hasStoredKey || sessionApiKey ? '🟢 Live Gemini Triage Mode Active' : '🟡 Local Smart Analyzer Fallback Mode Active'}
              </span>
            </div>

            <div className="action-buttons-row" style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={loadMockBatch}
                disabled={loading}
                style={{ flex: 1 }}
              >
                📝 Load Mock Batch
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={loading || !inputText.trim()}
                style={{ flex: 1 }}
              >
                {loading ? 'Analyzing...' : 'Triage Batch ⚡'}
              </button>
            </div>
          </form>
        </div>

        {/* Right Side: Results Panel */}
        <div className="grid-span-2" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {loading && (
            <div className="card triage-progress-card animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h3>Triage Engine In Progress</h3>
              <div className="progress-steps-list" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {activeSteps.map((step, idx) => (
                  <div key={idx} className={`step-row ${step.status}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem' }}>
                    <span className="step-bullet" style={{ fontWeight: 700 }}>
                      {step.status === 'done' && '✓'}
                      {step.status === 'running' && <span className="spinner animate-spin"></span>}
                      {step.status === 'pending' && '•'}
                    </span>
                    <span className="step-label" style={{ color: step.status === 'pending' ? 'var(--text-muted)' : 'var(--text-main)' }}>{step.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && triageResults.length === 0 && (
            <div className="card triage-empty-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '6rem 2rem', gap: '12px', textAlign: 'center', borderStyle: 'dashed' }}>
              <svg width="48" height="48" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1" style={{ color: 'var(--text-muted)' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              <h3 style={{ color: 'var(--text-main)' }}>Reviewer Triage Results Console</h3>
              <p className="text-muted" style={{ fontSize: '0.85rem', maxWidth: '380px' }}>
                Paste custom support text on the left, or press "Load Mock Batch" to analyze security-sensitive exposures.
              </p>
            </div>
          )}

          {!loading && triageResults.length > 0 && (
            <div className="results-list-container animate-slide-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Triage Results ({triageResults.length})</h3>
                <span className="badge badge-low">Ingestion Sync Ready</span>
              </div>

              {triageResults.map((item, idx) => {
                const isPromoted = promotedIndexList.includes(idx);
                return (
                  <div
                    key={idx}
                    className={`card triage-result-card ${item.isSecuritySensitive ? 'security-alert-theme' : ''}`}
                    style={{
                      padding: '1.25rem',
                      borderLeftWidth: '5px',
                      borderLeftColor: item.isSecuritySensitive ? 'var(--sev-critical)' : 'var(--primary)',
                      position: 'relative'
                    }}
                  >
                    {/* Security Flag warning banner if sensitive */}
                    {item.isSecuritySensitive && (
                      <div className="security-sensitive-banner animate-pulse">
                        <span className="sec-banner-icon">🛡️ SECURITY INCIDENT DETECTED</span>
                        <span className="sec-banner-sub">Urgent credentials rotation & logging isolation advised</span>
                      </div>
                    )}

                    {/* Incident Card Header */}
                    <div className="triage-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginTop: item.isSecuritySensitive ? '12px' : '0' }}>
                      <div className="badge-headers" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <span className="badge badge-low" style={{ backgroundColor: 'var(--bg-input)', color: 'var(--text-main)', textTransform: 'none' }}>
                          Category: <strong>{item.classification}</strong>
                        </span>
                        <span className={`badge badge-${item.urgency}`}>{item.urgency} Urgency</span>
                        <span className="badge badge-low">{item.confidence}% confidence</span>
                      </div>

                      {isPromoted ? (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <span className="badge badge-low" style={{ backgroundColor: 'var(--bg-input)', color: 'var(--sev-low)', padding: '6px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', textTransform: 'none' }}>✓ Promoted</span>
                          <button
                            className="btn-secondary"
                            onClick={() => {
                              const ticketId = promotedTickets[idx];
                              if (ticketId) {
                                setSelectedTicketId(ticketId);
                                setActivePage('tickets');
                              }
                            }}
                            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                          >
                            View Ticket
                          </button>
                        </div>
                      ) : (
                        <button
                          className="btn-primary"
                          onClick={() => handlePromote(item, idx)}
                          style={{ padding: '6px 12px', fontSize: '0.8rem', whiteSpace: 'nowrap' }}
                        >
                          Promote to Ticket
                        </button>
                      )}
                    </div>

                    {/* Original description */}
                    <div className="description-snippet" style={{ marginTop: '12px' }}>
                      <h5 style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Original Report</h5>
                      <p style={{ fontSize: '0.85rem', lineHeight: 1.4, whiteSpace: 'pre-wrap', backgroundColor: 'var(--bg-input)', padding: '8px 12px', borderRadius: 'var(--radius-sm)' }}>
                        {item.description}
                      </p>
                    </div>

                    {/* AI Assessment reasoning */}
                    <div className="analysis-reasoning" style={{ marginTop: '12px' }}>
                      <h5 style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '2px' }}>AI Reasoning</h5>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-main)', fontStyle: 'italic' }}>
                        {item.reasoning}
                      </p>
                    </div>

                    {/* Routing target & Recommended Actions */}
                    <div className="triage-remediation-row" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '14px', marginTop: '12px', borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
                      <div>
                        <h5 style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '2px' }}>Route Owner</h5>
                        <code style={{ fontSize: '0.8rem', padding: '2px 6px', backgroundColor: 'var(--bg-input)', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-color)' }}>
                          {item.routingDestination}
                        </code>
                      </div>

                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                          <h5 style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Suggested Response</h5>
                          <button
                            type="button"
                            className="btn-ghost"
                            onClick={() => handleCopyResponse(item.suggestedFirstResponse)}
                            style={{ fontSize: '0.7rem', padding: '2px 6px' }}
                          >
                            Copy Response
                          </button>
                        </div>
                        <p style={{ fontSize: '0.8rem', lineHeight: 1.3, backgroundColor: 'rgba(99, 102, 241, 0.05)', border: '1px solid rgba(99, 102, 241, 0.15)', padding: '6px 10px', borderRadius: 'var(--radius-xs)', color: 'var(--text-main)' }}>
                          {item.suggestedFirstResponse}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .batch-triage-page {
          height: calc(100vh - var(--navbar-height));
          overflow-y: auto;
        }

        .grid-span-1 {
          grid-column: span 1;
        }

        .grid-span-2 {
          grid-column: span 2;
        }

        @media (max-width: 1024px) {
          .grid-span-1, .grid-span-2 {
            grid-column: span 3;
          }
        }

        .batch-input-card h3, .triage-progress-card h3 {
          font-size: 1rem;
          font-weight: 700;
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 8px;
        }

        /* Security sensitive highlight */
        .triage-result-card.security-alert-theme {
          background-color: rgba(239, 68, 68, 0.02);
          border: 1px solid rgba(239, 68, 68, 0.35);
          box-shadow: 0 0 14px rgba(239, 68, 68, 0.1);
        }

        .security-sensitive-banner {
          background-color: var(--sev-critical);
          color: white;
          padding: 6px 12px;
          border-radius: var(--radius-sm);
          display: flex;
          flex-direction: column;
          gap: 2px;
          margin-bottom: 10px;
        }

        .sec-banner-icon {
          font-weight: 700;
          font-size: 0.8rem;
          letter-spacing: 0.05em;
        }

        .sec-banner-sub {
          font-size: 0.7rem;
          opacity: 0.9;
        }

        .step-row.done {
          color: var(--sev-low);
        }

        .step-row.running {
          color: var(--primary);
          font-weight: 600;
        }

        .spinner {
          display: inline-block;
          width: 10px;
          height: 10px;
          border: 2px solid currentColor;
          border-right-color: transparent;
          border-radius: 50%;
        }

        @keyframes pulse {
          0% { opacity: 0.9; }
          50% { opacity: 1; }
          100% { opacity: 0.9; }
        }

        .animate-pulse {
          animation: pulse 2.5s infinite ease-in-out;
        }
      `}</style>
    </div>
  );
};
