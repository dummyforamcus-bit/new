import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import type { PageId } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { AIChat } from './components/AIChat';
import { Tickets } from './components/Tickets';
import { ToastProvider } from './components/Toast';

import './styles/global.css';

const App: React.FC = () => {
  // Theme state: dark mode active by default
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activePage, setActivePage] = useState<PageId>('batchTriage');
  
  // Responsive sidebar configurations
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Cross-page routing parameters
  const [selectedChatContext, setSelectedChatContext] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState('');

  // Sync theme changes to data attribute on root HTML node
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const renderActivePage = () => {
    switch (activePage) {
      case 'tickets':
        return (
          <Tickets
            selectedTicketId={selectedTicketId}
            setSelectedTicketId={setSelectedTicketId}
          />
        );
      case 'batchTriage':
      default:
        return (
          <AIChat
            selectedChatContext={selectedChatContext}
            setSelectedChatContext={setSelectedChatContext}
          />
        );
    }
  };

  return (
    <ToastProvider>
      <div className="app-container">
        {/* Responsive Side Panel */}
        <Sidebar
          activePage={activePage}
          setActivePage={setActivePage}
          theme={theme}
          setTheme={setTheme}
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
        />

        {/* Core Layout Right-Pane */}
        <div className="main-content">
          {/* Header Panel */}
          <Navbar
            activePage={activePage}
            mobileOpen={mobileOpen}
            setMobileOpen={setMobileOpen}
          />

          {/* Dynamic Scroll View */}
          <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {renderActivePage()}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
};

export default App;
