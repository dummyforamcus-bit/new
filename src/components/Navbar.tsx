import React, { useState } from 'react';
import type { PageId } from './Sidebar';

interface NavbarProps {
  activePage: PageId;
  setMobileOpen: (open: boolean) => void;
  mobileOpen: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ activePage, setMobileOpen, mobileOpen }) => {
  const [showNotifications, setShowNotifications] = useState(false);

  const notifications = [
    { id: '1', title: 'Critical Alert Saturation', description: 'Primary DB connections running at 94% threshold.', time: '5m ago', unread: true },
    { id: '2', title: 'AI Recommendation Ready', description: 'Root cause for Auth Service latency anomaly resolved.', time: '20m ago', unread: true },
    { id: '3', title: 'Webhook Refreshed', description: 'Stripe webhook subscription validated.', time: '2h ago', unread: false }
  ];

  const getPageTitle = (page: PageId) => {
    switch (page) {
      case 'batchTriage':
        return 'AI Chat Workspace';
      case 'tickets':
        return 'Incident Tickets Console';
      default:
        return 'Triage Copilot';
    }
  };

  return (
    <header className="navbar glass-panel">
      {/* Left section: Hamburger for mobile + Page title */}
      <div className="navbar-left">
        <button className="mobile-toggle mobile-only" onClick={() => setMobileOpen(!mobileOpen)} title="Toggle menu">
          <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <h1 className="navbar-title">{getPageTitle(activePage)}</h1>
      </div>

      {/* Middle section: Global search input */}
      <div className="navbar-search desktop-only">
        <span className="search-icon">
          <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </span>
        <input type="text" placeholder="Search incidents, logs, tickets..." />
      </div>

      {/* Right section: System health indicator, Notifications, Profile dropdown placeholder */}
      <div className="navbar-right">
        {/* System Health */}
        <div className="system-health desktop-only">
          <span className="health-dot animate-pulse"></span>
          <span className="health-label">System Operational</span>
        </div>

        {/* Notifications Icon with unread indicator badge */}
        <div className="notification-wrapper">
          <button
            className="navbar-btn"
            onClick={() => setShowNotifications(!showNotifications)}
            title="Notifications"
          >
            <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.07 6.07 0 00-1-3.59M15 17a3 3 0 11-6 0m6 0H9m3 0V4a2 2 0 00-2-2 2 2 0 00-2 2v3m-6 4H3m3.18 0l1.7-.8M6.34 17.66l.7-.7M17.66 17.66l-.7-.7M17.66 6.34l-.7.7M12 21a9.003 9.003 0 008.354-5.646" />
            </svg>
            <span className="unread-badge">2</span>
          </button>

          {/* Notifications Dropdown Panel */}
          {showNotifications && (
            <div className="notifications-dropdown glass-panel animate-fade-in">
              <div className="dropdown-header">
                <h3>System Notifications</h3>
                <button className="btn-ghost" style={{ fontSize: '0.75rem', padding: '2px 8px' }}>Mark all read</button>
              </div>
              <div className="dropdown-body">
                {notifications.map((notif) => (
                  <div key={notif.id} className={`notification-item ${notif.unread ? 'unread' : ''}`}>
                    <div className="item-dot"></div>
                    <div className="item-content">
                      <h4 className="item-title">{notif.title}</h4>
                      <p className="item-description">{notif.description}</p>
                      <span className="item-time">{notif.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .navbar {
          height: var(--navbar-height);
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 2rem;
          border-bottom: 1px solid var(--border-color);
          background-color: var(--bg-navbar);
          z-index: 90;
        }

        .navbar-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .navbar-title {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--text-main);
          letter-spacing: -0.01em;
        }

        .navbar-search {
          position: relative;
          width: 320px;
        }

        .navbar-search input {
          width: 100%;
          padding-left: 2.25rem;
          background-color: var(--bg-input);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-full);
          font-size: 0.85rem;
        }

        .search-icon {
          position: absolute;
          left: 12px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-muted);
          pointer-events: none;
          display: flex;
          align-items: center;
        }

        .navbar-right {
          display: flex;
          align-items: center;
          gap: 20px;
        }

        .system-health {
          display: flex;
          align-items: center;
          gap: 8px;
          background-color: var(--bg-input);
          padding: 6px 12px;
          border-radius: var(--radius-full);
          border: 1px solid var(--border-color);
        }

        .health-dot {
          width: 8px;
          height: 8px;
          background-color: var(--sev-low);
          border-radius: var(--radius-full);
          box-shadow: 0 0 8px var(--sev-low);
        }

        .health-label {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-muted);
        }

        .notification-wrapper {
          position: relative;
        }

        .navbar-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          padding: 8px;
          border-radius: var(--radius-full);
          cursor: pointer;
          position: relative;
          display: flex;
          align-items: center;
        }

        .navbar-btn:hover {
          color: var(--text-main);
          background-color: var(--bg-card-hover);
        }

        .unread-badge {
          position: absolute;
          top: 4px;
          right: 4px;
          width: 15px;
          height: 15px;
          border-radius: var(--radius-full);
          background-color: var(--sev-critical);
          color: white;
          font-size: 0.65rem;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .notifications-dropdown {
          position: absolute;
          top: calc(100% + 12px);
          right: -10px;
          width: 320px;
          border-radius: var(--radius-lg);
          border: 1px solid var(--border-color);
          box-shadow: var(--shadow-xl);
          background-color: var(--bg-card);
          overflow: hidden;
          z-index: 100;
        }

        .dropdown-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          border-bottom: 1px solid var(--border-color);
          background-color: var(--bg-input);
        }

        .dropdown-header h3 {
          font-size: 0.875rem;
          font-weight: 600;
        }

        .dropdown-body {
          max-height: 280px;
          overflow-y: auto;
        }

        .notification-item {
          display: flex;
          gap: 12px;
          padding: 12px 16px;
          border-bottom: 1px solid var(--border-color);
          cursor: pointer;
          transition: background-color var(--transition-fast);
        }

        .notification-item:hover {
          background-color: var(--bg-card-hover);
        }

        .notification-item.unread {
          background-color: var(--primary-light);
        }

        .notification-item.unread .item-dot {
          background-color: var(--primary);
        }

        .item-dot {
          width: 8px;
          height: 8px;
          border-radius: var(--radius-full);
          margin-top: 6px;
          background-color: transparent;
        }

        .item-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .item-title {
          font-size: 0.825rem;
          font-weight: 600;
          color: var(--text-main);
        }

        .item-description {
          font-size: 0.75rem;
          color: var(--text-muted);
          line-height: 1.3;
        }

        .item-time {
          font-size: 0.7rem;
          color: var(--text-muted);
        }

        /* Pulsing indicator animations */
        @keyframes pulse {
          0% { transform: scale(0.95); opacity: 0.7; }
          50% { transform: scale(1.05); opacity: 1; }
          100% { transform: scale(0.95); opacity: 0.7; }
        }
        
        .animate-pulse {
          animation: pulse 2s infinite ease-in-out;
        }

        .mobile-only {
          display: none;
        }

        @media (max-width: 768px) {
          .mobile-only {
            display: flex;
          }
          .navbar {
            padding: 0 1rem;
          }
        }
      `}</style>
    </header>
  );
};
