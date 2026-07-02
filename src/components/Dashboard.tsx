import React, { useState, useEffect } from 'react';
import { api } from '../api';
import type { Ticket } from '../api';
import type { PageId } from './Sidebar';

interface DashboardProps {
  setActivePage: (page: PageId) => void;
  setSelectedChatContext: (context: string) => void;
  setSelectedTicketId: (id: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ setActivePage, setSelectedChatContext, setSelectedTicketId }) => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const [aggStats, recentTickets] = await Promise.all([
          api.getAnalytics(),
          api.getTickets()
        ]);
        setStats(aggStats);
        setTickets(recentTickets.slice(0, 4)); // Only show top 4 recent
      } catch (err) {
        console.error('Failed to load dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboardData();
  }, []);

  const handleTriageClick = (ticket: Ticket) => {
    setSelectedChatContext(`Analyze incident details for ${ticket.id}: ${ticket.title}. Service: ${ticket.service}. Logs analyzed: ${ticket.logsAnalyzed || 'None'}.`);
    setActivePage('batchTriage');
  };

  const handleTicketDetailsClick = (id: string) => {
    setSelectedTicketId(id);
    setActivePage('tickets');
  };

  if (loading) {
    return (
      <div className="page-container">
        {/* Loading Skeletons */}
        <div className="skeleton-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card skeleton-card">
              <div className="skeleton skeleton-title"></div>
              <div className="skeleton skeleton-value"></div>
              <div className="skeleton skeleton-desc"></div>
            </div>
          ))}
        </div>
        <div className="grid-cols-2 gap-lg" style={{ marginTop: '2rem' }}>
          <div className="card skeleton-chart-container">
            <div className="skeleton skeleton-title" style={{ width: '40%' }}></div>
            <div className="skeleton skeleton-bar-chart"></div>
          </div>
          <div className="card skeleton-chart-container">
            <div className="skeleton skeleton-title" style={{ width: '40%' }}></div>
            <div className="skeleton skeleton-bar-chart"></div>
          </div>
        </div>
        <style>{`
          .skeleton-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 1.25rem;
          }
          @media (max-width: 1024px) {
            .skeleton-grid { grid-template-columns: repeat(2, 1fr); }
          }
          @media (max-width: 768px) {
            .skeleton-grid { grid-template-columns: 1fr; }
          }
          .skeleton-card {
            height: 120px;
          }
          .skeleton {
            background: linear-gradient(90deg, var(--border-color) 25%, var(--bg-card-hover) 50%, var(--border-color) 75%);
            background-size: 200% 100%;
            animation: skeleton-loading 1.5s infinite;
            border-radius: var(--radius-xs);
          }
          .skeleton-title {
            height: 14px;
            width: 60%;
            margin-bottom: 12px;
          }
          .skeleton-value {
            height: 28px;
            width: 40%;
            margin-bottom: 8px;
          }
          .skeleton-desc {
            height: 10px;
            width: 80%;
          }
          .skeleton-chart-container {
            height: 280px;
          }
          .skeleton-bar-chart {
            height: 180px;
            width: 100%;
            margin-top: 24px;
          }
          @keyframes skeleton-loading {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
          }
        `}</style>
      </div>
    );
  }

  // Calculate percentages and variables for custom SVGs
  const critical = stats.bySeverity.critical;
  const high = stats.bySeverity.high;
  const medium = stats.bySeverity.medium;
  const low = stats.bySeverity.low;

  // Donut chart calculations
  const totalSev = critical + high + medium + low || 1;
  const criticalPct = (critical / totalSev) * 100;
  const highPct = (high / totalSev) * 100;
  const mediumPct = (medium / totalSev) * 100;
  const lowPct = (low / totalSev) * 100;

  // Calculate strokes for Donut
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  
  const strokeCritical = (criticalPct / 100) * circumference;
  const strokeHigh = (highPct / 100) * circumference;
  const strokeMedium = (mediumPct / 100) * circumference;
  const strokeLow = (lowPct / 100) * circumference;

  const offsetCritical = 0;
  const offsetHigh = strokeCritical;
  const offsetMedium = strokeCritical + strokeHigh;
  const offsetLow = strokeCritical + strokeHigh + strokeMedium;

  // Volume Bar Chart Calculations
  const maxCount = Math.max(...stats.volumeOverTime.map((d: any) => d.count)) || 1;

  return (
    <div className="page-container animate-fade-in">
      {/* Metrics Card Grid */}
      <div className="grid-cols-4 gap-md">
        {/* Metric 1 */}
        <div className="card card-hover metric-card">
          <div className="metric-header">
            <span className="metric-title">Active Incidents</span>
            <span className="metric-icon alert-icon">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </span>
          </div>
          <div className="metric-value">{critical + high}</div>
          <div className="metric-subtext">
            <span className="text-trend-down">
              <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" style={{ display: 'inline' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 13l-7 7-7-7m14-6l-7 7-7-7" />
              </svg>{' '}
              14% vs yesterday
            </span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="card card-hover metric-card">
          <div className="metric-header">
            <span className="metric-title">Mean Time to Resolve (MTTR)</span>
            <span className="metric-icon timer-icon">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <div className="metric-value">{stats.resolutionStats.mttrHours}h</div>
          <div className="metric-subtext">
            <span className="text-trend-down">
              <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" style={{ display: 'inline' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 13l-7 7-7-7m14-6l-7 7-7-7" />
              </svg>{' '}
              8% from last week
            </span>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="card card-hover metric-card">
          <div className="metric-header">
            <span className="metric-title">AI Triage Rate</span>
            <span className="metric-icon ai-icon">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </span>
          </div>
          <div className="metric-value">{stats.resolutionStats.aiTriagePercentage}%</div>
          <div className="metric-subtext">
            <span className="text-trend-up">
              <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" style={{ display: 'inline' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 11l7-7 7 7M5 19l7-7 7 7" />
              </svg>{' '}
              +3.2% automated classification
            </span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="card card-hover metric-card">
          <div className="metric-header">
            <span className="metric-title">Total Logs Digested</span>
            <span className="metric-icon stats-icon">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </span>
          </div>
          <div className="metric-value">{stats.resolutionStats.totalAnalyzed}</div>
          <div className="metric-subtext">
            <span>Real-time ingestion active</span>
          </div>
        </div>
      </div>

      {/* Main Dashboard Charts section */}
      <div className="dashboard-charts grid-cols-2 gap-lg">
        {/* Left Chart: Volume trends */}
        <div className="card chart-panel">
          <div className="chart-header">
            <h3>Incident Volume Over Time</h3>
            <span className="text-muted" style={{ fontSize: '0.8rem' }}>Last 7 Days</span>
          </div>
          <div className="chart-body">
            <div className="volume-bars">
              {stats.volumeOverTime.map((d: any, idx: number) => {
                const heightPct = (d.count / maxCount) * 100;
                return (
                  <div key={idx} className="bar-wrapper">
                    <div className="bar-tooltip">{d.count} Incidents</div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ height: `${heightPct}%` }}></div>
                    </div>
                    <span className="bar-label">{d.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Chart: Severity breakdown */}
        <div className="card chart-panel">
          <div className="chart-header">
            <h3>Severity Distribution</h3>
            <span className="text-muted" style={{ fontSize: '0.8rem' }}>Open Cases</span>
          </div>
          <div className="chart-body donut-chart-body">
            {/* Custom SVG Donut */}
            <div className="donut-wrapper">
              <svg width="160" height="160" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r={radius} fill="transparent" stroke="var(--bg-card-hover)" strokeWidth="12" />
                {/* Critical */}
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="transparent"
                  stroke="var(--sev-critical)"
                  strokeWidth="12"
                  strokeDasharray={`${strokeCritical} ${circumference - strokeCritical}`}
                  strokeDashoffset={-offsetCritical}
                  transform="rotate(-90 60 60)"
                />
                {/* High */}
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="transparent"
                  stroke="var(--sev-high)"
                  strokeWidth="12"
                  strokeDasharray={`${strokeHigh} ${circumference - strokeHigh}`}
                  strokeDashoffset={-offsetHigh}
                  transform="rotate(-90 60 60)"
                />
                {/* Medium */}
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="transparent"
                  stroke="var(--sev-medium)"
                  strokeWidth="12"
                  strokeDasharray={`${strokeMedium} ${circumference - strokeMedium}`}
                  strokeDashoffset={-offsetMedium}
                  transform="rotate(-90 60 60)"
                />
                {/* Low */}
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="transparent"
                  stroke="var(--sev-low)"
                  strokeWidth="12"
                  strokeDasharray={`${strokeLow} ${circumference - strokeLow}`}
                  strokeDashoffset={-offsetLow}
                  transform="rotate(-90 60 60)"
                />
                <circle cx="60" cy="60" r="38" fill="var(--bg-card)" />
                <text x="60" y="58" textAnchor="middle" fill="var(--text-main)" fontSize="18" fontWeight="700">
                  {totalSev}
                </text>
                <text x="60" y="74" textAnchor="middle" fill="var(--text-muted)" fontSize="8" fontWeight="600" letterSpacing="0.05em">
                  TOTAL
                </text>
              </svg>
            </div>

            {/* Custom Legend */}
            <div className="donut-legend">
              <div className="legend-item">
                <span className="legend-dot" style={{ backgroundColor: 'var(--sev-critical)' }}></span>
                <span className="legend-label">Critical</span>
                <span className="legend-count">{critical}</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot" style={{ backgroundColor: 'var(--sev-high)' }}></span>
                <span className="legend-label">High</span>
                <span className="legend-count">{high}</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot" style={{ backgroundColor: 'var(--sev-medium)' }}></span>
                <span className="legend-label">Medium</span>
                <span className="legend-count">{medium}</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot" style={{ backgroundColor: 'var(--sev-low)' }}></span>
                <span className="legend-label">Low</span>
                <span className="legend-count">{low}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Incidents Table / Stream Feed */}
      <div className="card table-panel">
        <div className="table-header">
          <h3>Active Incidents Feed</h3>
          <button className="btn-secondary" onClick={() => setActivePage('tickets')}>
            View All Tickets
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </div>
        <div className="table-responsive">
          <table className="recent-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Incident details</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Impacted Service</th>
                <th>Created</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id} className="table-row">
                  <td className="row-id">
                    <button className="link-btn" onClick={() => handleTicketDetailsClick(t.id)}>
                      {t.id}
                    </button>
                  </td>
                  <td>
                    <div className="row-details">
                      <span className="row-title">{t.title}</span>
                      <span className="row-desc truncate">{t.description}</span>
                    </div>
                  </td>
                  <td>
                    <span className={`badge badge-${t.severity}`}>{t.severity}</span>
                  </td>
                  <td>
                    <span className={`badge badge-${t.status}`}>{t.status}</span>
                  </td>
                  <td className="service-name">
                    <code>{t.service}</code>
                  </td>
                  <td className="time-col">{new Date(t.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="actions-col">
                    <div className="row-actions">
                      <button
                        className="btn-ghost triage-btn"
                        onClick={() => handleTriageClick(t)}
                        title="Analyze with AI Copilot"
                      >
                        <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                        Triage
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        .metric-card {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .metric-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .metric-title {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .metric-icon {
          width: 32px;
          height: 32px;
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .alert-icon { background-color: rgba(239, 68, 68, 0.1); color: var(--sev-critical); }
        .timer-icon { background-color: rgba(249, 115, 22, 0.1); color: var(--sev-high); }
        .ai-icon { background-color: rgba(99, 102, 241, 0.1); color: var(--primary); }
        .stats-icon { background-color: rgba(16, 185, 129, 0.1); color: var(--sev-low); }

        .metric-value {
          font-size: 2rem;
          font-weight: 700;
          color: var(--text-main);
          line-height: 1;
          margin-top: 4px;
        }

        .metric-subtext {
          font-size: 0.75rem;
          color: var(--text-muted);
          font-weight: 500;
        }

        .text-trend-down { color: var(--sev-low); }
        .text-trend-up { color: var(--sev-critical); }

        /* Chart Panels */
        .chart-panel {
          min-height: 320px;
          display: flex;
          flex-direction: column;
        }

        .chart-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
        }

        .chart-header h3 {
          font-size: 1rem;
          font-weight: 700;
        }

        .chart-body {
          flex: 1;
          display: flex;
          align-items: flex-end;
          width: 100%;
        }

        .volume-bars {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          width: 100%;
          height: 180px;
          padding-bottom: 10px;
        }

        .bar-wrapper {
          display: flex;
          flex-direction: column;
          align-items: center;
          flex: 1;
          position: relative;
        }

        .bar-track {
          width: 24px;
          height: 140px;
          background-color: var(--bg-input);
          border-radius: var(--radius-full);
          overflow: hidden;
          display: flex;
          align-items: flex-end;
        }

        .bar-fill {
          width: 100%;
          background: linear-gradient(180deg, var(--primary), var(--secondary));
          border-radius: var(--radius-full);
          transition: height var(--transition-normal);
        }

        .bar-label {
          font-size: 0.75rem;
          color: var(--text-muted);
          margin-top: 8px;
          font-weight: 600;
        }

        .bar-tooltip {
          position: absolute;
          bottom: 100%;
          background-color: var(--text-main);
          color: var(--bg-card);
          font-size: 0.7rem;
          font-weight: 600;
          padding: 4px 8px;
          border-radius: var(--radius-xs);
          opacity: 0;
          pointer-events: none;
          transform: translateY(-5px);
          transition: opacity var(--transition-fast), transform var(--transition-fast);
          white-space: nowrap;
          z-index: 10;
        }

        .bar-wrapper:hover .bar-tooltip {
          opacity: 1;
          transform: translateY(0);
        }

        .donut-chart-body {
          display: flex;
          align-items: center;
          justify-content: space-around;
          flex-direction: row;
        }

        .donut-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .donut-legend {
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-width: 120px;
        }

        .legend-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.8rem;
          font-weight: 500;
        }

        .legend-dot {
          width: 10px;
          height: 10px;
          border-radius: var(--radius-full);
        }

        .legend-label {
          color: var(--text-muted);
          flex: 1;
        }

        .legend-count {
          font-weight: 700;
          color: var(--text-main);
        }

        /* Recent Incidents Table */
        .table-panel {
          margin-top: 0.5rem;
        }

        .table-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.25rem;
        }

        .table-header h3 {
          font-size: 1rem;
          font-weight: 700;
        }

        .table-responsive {
          width: 100%;
          overflow-x: auto;
        }

        .recent-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
        }

        .recent-table th {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 10px 16px;
          border-bottom: 1px solid var(--border-color);
        }

        .recent-table td {
          padding: 12px 16px;
          border-bottom: 1px solid var(--border-color);
          font-size: 0.85rem;
        }

        .table-row {
          transition: background-color var(--transition-fast);
        }

        .table-row:hover {
          background-color: var(--bg-card-hover);
        }

        .row-id button {
          font-family: var(--font-mono);
          font-weight: 600;
          color: var(--primary);
          background: transparent;
          border: none;
          padding: 0;
          cursor: pointer;
        }

        .row-id button:hover {
          text-decoration: underline;
        }

        .row-details {
          display: flex;
          flex-direction: column;
          gap: 2px;
          max-width: 280px;
        }

        .row-title {
          font-weight: 600;
          color: var(--text-main);
        }

        .row-desc {
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .truncate {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .service-name code {
          background-color: var(--bg-input);
          padding: 2px 6px;
          border-radius: var(--radius-xs);
          border: 1px solid var(--border-color);
          font-family: var(--font-mono);
          font-size: 0.75rem;
        }

        .time-col {
          color: var(--text-muted);
          font-size: 0.8rem;
        }

        .row-actions {
          display: flex;
          justify-content: flex-end;
        }

        .triage-btn {
          font-size: 0.75rem;
          padding: 6px 12px;
          border-radius: var(--radius-md);
        }

        @media (max-width: 768px) {
          .donut-chart-body {
            flex-direction: column;
            gap: 20px;
          }
        }
      `}</style>
    </div>
  );
};
