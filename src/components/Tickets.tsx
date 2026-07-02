import React, { useState, useEffect } from 'react';
import { api } from '../api';
import type { Ticket } from '../api';
import { useToast } from './Toast';

interface TicketsProps {
  selectedTicketId: string;
  setSelectedTicketId: (id: string) => void;
}

export const Tickets: React.FC<TicketsProps> = ({ selectedTicketId, setSelectedTicketId }) => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  
  // Drawer state
  const [commentInput, setCommentInput] = useState('');
  const [statusUpdate, setStatusUpdate] = useState('');
  const [assigneeUpdate, setAssigneeUpdate] = useState('');
  const [drawerLoading, setDrawerLoading] = useState(false);

  const { showToast } = useToast();
  const itemsPerPage = 8;

  // Load tickets list
  const loadTickets = async () => {
    try {
      setLoading(true);
      const res = await api.getTickets();
      setTickets(res);
    } catch (err) {
      showToast('Failed to load tickets list.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  // Sync drawer selection
  useEffect(() => {
    if (selectedTicketId && tickets.length > 0) {
      const ticket = tickets.find((t) => t.id === selectedTicketId);
      if (ticket) {
        setSelectedTicket(ticket);
        setStatusUpdate(ticket.status);
        setAssigneeUpdate(ticket.assignedTo);
      }
    }
  }, [selectedTicketId, tickets]);

  const handleCloseDrawer = () => {
    setSelectedTicket(null);
    setSelectedTicketId('');
  };

  // Update properties on ticket
  const handleUpdateProperties = async () => {
    if (!selectedTicket) return;
    try {
      setDrawerLoading(true);
      const updated = await api.updateTicket(selectedTicket.id, {
        status: statusUpdate as any,
        assignedTo: assigneeUpdate
      });
      // Sync list state
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setSelectedTicket(updated);
      showToast(`Incident properties updated.`, 'success');
    } catch (err) {
      showToast('Failed to save updates.', 'error');
    } finally {
      setDrawerLoading(false);
    }
  };

  // Add Comment
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !commentInput.trim()) return;

    try {
      setDrawerLoading(true);
      const updated = await api.addTicketComment(selectedTicket.id, commentInput, 'John Doe');
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setSelectedTicket(updated);
      setCommentInput('');
      showToast('Comment posted to activity audit log.', 'success');
    } catch (err) {
      showToast('Failed to submit comment.', 'error');
    } finally {
      setDrawerLoading(false);
    }
  };

  // Filters logic
  const filteredTickets = tickets.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          t.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          t.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSeverity = filterSeverity === 'all' || t.severity === filterSeverity;
    const matchesStatus = filterStatus === 'all' || t.status === filterStatus;
    return matchesSearch && matchesSeverity && matchesStatus;
  });

  // Sorting logic
  const sortedTickets = [...filteredTickets].sort((a, b) => {
    let fieldA = a[sortBy as keyof Ticket];
    let fieldB = b[sortBy as keyof Ticket];

    if (typeof fieldA === 'string' && typeof fieldB === 'string') {
      return sortOrder === 'asc' ? fieldA.localeCompare(fieldB) : fieldB.localeCompare(fieldA);
    }
    if (typeof fieldA === 'number' && typeof fieldB === 'number') {
      return sortOrder === 'asc' ? fieldA - fieldB : fieldB - fieldA;
    }
    return 0;
  });

  // Pagination calculations
  const totalPages = Math.ceil(sortedTickets.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedTickets = sortedTickets.slice(startIndex, startIndex + itemsPerPage);

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  return (
    <div className="tickets-page-wrapper page-container animate-fade-in">
      {/* Search and filter panel */}
      <div className="card filters-card">
        <div className="filters-row">
          <div className="filter-input-group search-group">
            <label>Search</label>
            <div className="search-box-wrapper">
              <input
                type="text"
                placeholder="Search incident titles, IDs..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>

          <div className="filter-input-group">
            <label>Severity</label>
            <select
              value={filterSeverity}
              onChange={(e) => {
                setFilterSeverity(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="filter-input-group">
            <label>Status</label>
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="investigating">Investigating</option>
              <option value="mitigated">Mitigated</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tickets List Table */}
      <div className="card tickets-table-card">
        {loading ? (
          <div className="table-loading-container">
            <span className="spinner animate-spin" style={{ width: '32px', height: '32px', color: 'var(--primary)' }}></span>
            <span>Fetching active incident logs...</span>
          </div>
        ) : paginatedTickets.length === 0 ? (
          <div className="empty-state-container">
            <svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" />
            </svg>
            <h3>No incidents found</h3>
            <p>Adjust your search filters or generate ticket items from Copilot Chat.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="tickets-table">
                <thead>
                  <tr>
                    <th onClick={() => toggleSort('id')} className="sortable-header">
                      ID {sortBy === 'id' && (sortOrder === 'asc' ? '▲' : '▼')}
                    </th>
                    <th>Incident Summary</th>
                    <th onClick={() => toggleSort('severity')} className="sortable-header">
                      Severity {sortBy === 'severity' && (sortOrder === 'asc' ? '▲' : '▼')}
                    </th>
                    <th onClick={() => toggleSort('status')} className="sortable-header">
                      Status {sortBy === 'status' && (sortOrder === 'asc' ? '▲' : '▼')}
                    </th>
                    <th>Service</th>
                    <th>Assigned To</th>
                    <th onClick={() => toggleSort('createdAt')} className="sortable-header">
                      Created {sortBy === 'createdAt' && (sortOrder === 'asc' ? '▲' : '▼')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTickets.map((t) => (
                    <tr
                      key={t.id}
                      className={`ticket-row ${selectedTicket?.id === t.id ? 'active-row' : ''}`}
                      onClick={() => {
                        setSelectedTicket(t);
                        setStatusUpdate(t.status);
                        setAssigneeUpdate(t.assignedTo);
                      }}
                    >
                      <td className="ticket-id-cell">{t.id}</td>
                      <td>
                        <div className="ticket-title-block">
                          <span className="ticket-title-text">{t.title}</span>
                          <span className="ticket-desc-text truncate">{t.description}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge-${t.severity}`}>{t.severity}</span>
                      </td>
                      <td>
                        <span className={`badge badge-${t.status}`}>{t.status}</span>
                      </td>
                      <td className="ticket-code-cell">
                        <code>{t.service}</code>
                      </td>
                      <td className="ticket-assignee">{t.assignedTo || 'Unassigned'}</td>
                      <td className="ticket-time-cell">{new Date(t.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="pagination-bar">
              <span className="pagination-info">
                Showing {startIndex + 1} - {Math.min(startIndex + itemsPerPage, sortedTickets.length)} of {sortedTickets.length} incidents
              </span>
              <div className="pagination-buttons">
                <button
                  className="btn-secondary"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                >
                  Previous
                </button>
                <span className="page-indicator">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  className="btn-secondary"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Side Slider Details Drawer */}
      <div className={`details-drawer glass-panel ${selectedTicket ? 'open' : ''}`}>
        {selectedTicket && (
          <>
            <div className="drawer-header">
              <div className="drawer-title-group">
                <span className="drawer-ticket-id">{selectedTicket.id}</span>
                <h2>{selectedTicket.title}</h2>
              </div>
              <button className="btn-ghost close-drawer-btn" onClick={handleCloseDrawer}>
                <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="drawer-body">
              {/* Properties Editor Section */}
              <div className="drawer-section properties-section">
                <h3>Incident Context</h3>
                <div className="properties-edit-grid">
                  <div className="prop-item">
                    <label>Status</label>
                    <select
                      value={statusUpdate}
                      onChange={(e) => setStatusUpdate(e.target.value)}
                    >
                      <option value="open">Open</option>
                      <option value="investigating">Investigating</option>
                      <option value="mitigated">Mitigated</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                  <div className="prop-item">
                    <label>Assignee</label>
                    <input
                      type="text"
                      value={assigneeUpdate}
                      onChange={(e) => setAssigneeUpdate(e.target.value)}
                    />
                  </div>
                </div>
                <button
                  className="btn-primary apply-prop-btn"
                  onClick={handleUpdateProperties}
                  disabled={drawerLoading}
                >
                  Update Properties
                </button>
              </div>

              {/* Description Context */}
              <div className="drawer-section">
                <h3>Diagnostic Details</h3>
                <p className="desc-text-body">{selectedTicket.description}</p>
                {selectedTicket.logsAnalyzed && (
                  <div className="attached-log-panel">
                    <span className="log-label">Ingested Logs</span>
                    <code>{selectedTicket.logsAnalyzed}</code>
                  </div>
                )}
              </div>

              {/* AI Copilot Assessments */}
              {selectedTicket.summary && (
                <div className="drawer-section ai-insights-section">
                  <div className="ai-insights-header">
                    <h3>AI Copilot Insights</h3>
                    <span className="badge badge-low">{selectedTicket.confidence}% confidence</span>
                  </div>

                  <div className="insight-card">
                    <div className="insight-field">
                      <span className="insight-label">Synthesized Summary</span>
                      <span className="insight-val">{selectedTicket.summary}</span>
                    </div>
                    <div className="insight-field">
                      <span className="insight-label">Root Cause Hypothesis</span>
                      <span className="insight-val">{selectedTicket.rootCause}</span>
                    </div>
                    <div className="insight-field">
                      <span className="insight-label">Suggested Invalidation Actions</span>
                      <span className="insight-val code-block">{selectedTicket.resolution}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Comments and timeline audit trail */}
              <div className="drawer-section activity-timeline-section">
                <h3>Activity Trail & Discussion</h3>
                
                {/* Add comment input */}
                <form className="comment-form" onSubmit={handleAddComment}>
                  <textarea
                    placeholder="Post progress notes, CLI trace results..."
                    rows={3}
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                  />
                  <button type="submit" className="btn-secondary" disabled={drawerLoading || !commentInput.trim()}>
                    Post Update
                  </button>
                </form>

                {/* Log history List */}
                <div className="timeline-thread">
                  {selectedTicket.history.map((event) => (
                    <div key={event.id} className="timeline-event">
                      <div className="event-dot"></div>
                      <div className="event-content-block">
                        <div className="event-header">
                          <span className="event-author">{event.author}</span>
                          <span className="event-time">
                            {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <span className="event-action">{event.action}</span>
                        {event.note && <p className="event-note">{event.note}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <style>{`
        .tickets-page-wrapper {
          position: relative;
        }

        .filters-card {
          padding: 1rem 1.5rem;
        }

        .filters-row {
          display: flex;
          gap: 1.5rem;
          align-items: center;
        }

        .filter-input-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .search-group {
          flex: 1;
        }

        .filter-input-group label {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
        }

        .filter-input-group input, .filter-input-group select {
          width: 100%;
        }

        /* Tickets Table styling */
        .tickets-table-card {
          padding: 0;
          overflow: hidden;
        }

        .table-loading-container, .empty-state-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 4rem 2rem;
          gap: 12px;
          color: var(--text-muted);
        }

        .empty-state-container h3 {
          color: var(--text-main);
          font-size: 1.15rem;
          font-weight: 600;
        }

        .tickets-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
        }

        .tickets-table th {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 14px 20px;
          border-bottom: 1px solid var(--border-color);
          background-color: var(--bg-input);
        }

        .sortable-header {
          cursor: pointer;
          user-select: none;
        }

        .sortable-header:hover {
          color: var(--text-main);
        }

        .tickets-table td {
          padding: 14px 20px;
          border-bottom: 1px solid var(--border-color);
          font-size: 0.875rem;
        }

        .ticket-row {
          cursor: pointer;
          transition: background-color var(--transition-fast);
        }

        .ticket-row:hover {
          background-color: var(--bg-card-hover);
        }

        .ticket-row.active-row {
          background-color: var(--primary-light);
        }

        .ticket-id-cell {
          font-family: var(--font-mono);
          font-weight: 600;
          color: var(--primary);
        }

        .ticket-title-block {
          display: flex;
          flex-direction: column;
          max-width: 320px;
        }

        .ticket-title-text {
          font-weight: 600;
          color: var(--text-main);
        }

        .ticket-desc-text {
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .ticket-code-cell code {
          background-color: var(--bg-input);
          padding: 2px 6px;
          border-radius: var(--radius-xs);
          border: 1px solid var(--border-color);
          font-family: var(--font-mono);
          font-size: 0.75rem;
        }

        .ticket-assignee {
          font-weight: 500;
        }

        .pagination-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 20px;
          background-color: var(--bg-input);
          border-top: 1px solid var(--border-color);
        }

        .pagination-info {
          font-size: 0.75rem;
          color: var(--text-muted);
          font-weight: 500;
        }

        .pagination-buttons {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .page-indicator {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-muted);
        }

        /* Details Slider Drawer */
        .details-drawer {
          position: fixed;
          top: 0;
          right: 0;
          bottom: 0;
          width: 500px;
          background-color: var(--bg-sidebar);
          border-left: 1px solid var(--border-color);
          box-shadow: var(--shadow-xl);
          z-index: 101;
          display: flex;
          flex-direction: column;
          transform: translateX(100%);
          transition: transform var(--transition-normal);
        }

        .details-drawer.open {
          transform: translateX(0);
        }

        .drawer-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 1.5rem;
          border-bottom: 1px solid var(--border-color);
        }

        .drawer-title-group {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .drawer-ticket-id {
          font-family: var(--font-mono);
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--primary);
        }

        .drawer-title-group h2 {
          font-size: 1.2rem;
          font-weight: 700;
          color: var(--text-main);
          line-height: 1.3;
        }

        .close-drawer-btn {
          border-radius: var(--radius-full);
          padding: 4px;
        }

        .drawer-body {
          flex: 1;
          overflow-y: auto;
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 2rem;
        }

        .drawer-section {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .drawer-section h3 {
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 6px;
        }

        .properties-edit-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .prop-item {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .prop-item label {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-muted);
        }

        .apply-prop-btn {
          align-self: flex-start;
          margin-top: 8px;
          font-size: 0.8rem;
          padding: 6px 12px;
        }

        .desc-text-body {
          font-size: 0.875rem;
          line-height: 1.5;
        }

        .attached-log-panel {
          display: flex;
          flex-direction: column;
          gap: 4px;
          margin-top: 8px;
        }

        .log-label {
          font-size: 0.7rem;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
        }

        .attached-log-panel code {
          background-color: var(--bg-input);
          border: 1px solid var(--border-color);
          padding: 6px 10px;
          border-radius: var(--radius-sm);
          font-family: var(--font-mono);
          font-size: 0.75rem;
        }

        /* AI Insights in Drawer */
        .ai-insights-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .insight-card {
          background-color: var(--bg-input);
          border: 1px solid var(--border-glow);
          border-radius: var(--radius-md);
          padding: 1rem;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .insight-field {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .insight-label {
          font-size: 0.7rem;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
        }

        .insight-val {
          font-size: 0.85rem;
          line-height: 1.4;
        }

        /* Timeline Trail */
        .comment-form {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-bottom: 12px;
        }

        .comment-form textarea {
          width: 100%;
          resize: none;
        }

        .comment-form button {
          align-self: flex-end;
          font-size: 0.8rem;
          padding: 6px 12px;
        }

        .timeline-thread {
          display: flex;
          flex-direction: column;
          gap: 16px;
          position: relative;
          padding-left: 14px;
          margin-top: 10px;
        }

        .timeline-thread::before {
          content: '';
          position: absolute;
          left: 3px;
          top: 8px;
          bottom: 8px;
          width: 2px;
          background-color: var(--border-color);
        }

        .timeline-event {
          position: relative;
          display: flex;
          gap: 12px;
        }

        .timeline-event .event-dot {
          width: 8px;
          height: 8px;
          border-radius: var(--radius-full);
          background-color: var(--primary);
          position: absolute;
          left: -14px;
          top: 6px;
          border: 2px solid var(--bg-sidebar);
        }

        .event-content-block {
          display: flex;
          flex-direction: column;
          gap: 4px;
          flex: 1;
        }

        .event-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .event-author {
          font-size: 0.8rem;
          font-weight: 700;
        }

        .event-time {
          font-size: 0.7rem;
          color: var(--text-muted);
        }

        .event-action {
          font-size: 0.8rem;
          color: var(--text-muted);
        }

        .event-note {
          font-size: 0.8rem;
          background-color: var(--bg-input);
          padding: 8px 12px;
          border-radius: var(--radius-sm);
          margin-top: 4px;
          border-left: 2px solid var(--text-muted);
          line-height: 1.4;
        }

        @media (max-width: 768px) {
          .details-drawer {
            width: 100%;
          }
          .filters-row {
            flex-direction: column;
            align-items: stretch;
            gap: 10px;
          }
        }
      `}</style>
    </div>
  );
};
