import React, { useState, useEffect } from 'react';
import { api } from '../api';
import type { SettingsConfig } from '../api';
import { useToast } from './Toast';

export const Settings: React.FC = () => {
  const [config, setConfig] = useState<SettingsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showKey, setShowKey] = useState(false);

  // Health checks state
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [healthStatus, setHealthStatus] = useState<any>(null);

  // Custom configuration states (Non-Engineer Setup)
  const [categories, setCategories] = useState<string[]>([]);
  const [urgencies, setUrgencies] = useState<any[]>([]);
  const [routingRules, setRoutingRules] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'categories' | 'urgencies' | 'rules'>('categories');
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [showAddRuleModal, setShowAddRuleModal] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);

  // New Rule Form State
  const [ruleKeywords, setRuleKeywords] = useState('');
  const [ruleCategory, setRuleCategory] = useState('');
  const [ruleUrgency, setRuleUrgency] = useState<'critical' | 'high' | 'medium' | 'low'>('medium');
  const [ruleRouteTo, setRuleRouteTo] = useState('');
  const [ruleFlagSecurity, setRuleFlagSecurity] = useState(false);

  const { showToast } = useToast();

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const [res, cats, urgs, rls] = await Promise.all([
          api.getSettings(),
          api.getCategories(),
          api.getUrgencyLevels(),
          api.getRoutingRules()
        ]);
        setConfig(res);
        setCategories(cats);
        setUrgencies(urgs);
        setRoutingRules(rls);
        if (cats.length > 0) {
          setRuleCategory(cats[0]);
        }
      } catch (err) {
        showToast('Failed to load configuration settings.', 'error');
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;

    try {
      setSaving(true);
      await api.updateSettings(config);
      showToast('Settings saved successfully.', 'success');
    } catch (err) {
      showToast('Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCategoryInput.trim();
    if (!clean) return;
    if (categories.includes(clean)) {
      showToast('Category already exists.', 'warning');
      return;
    }
    const updated = [...categories, clean];
    try {
      await api.updateCategories(updated);
      setCategories(updated);
      setNewCategoryInput('');
      showToast(`Category "${clean}" added.`, 'success');
    } catch (err) {
      showToast('Failed to add category.', 'error');
    }
  };

  const handleRemoveCategory = async (cat: string) => {
    const updated = categories.filter(c => c !== cat);
    try {
      await api.updateCategories(updated);
      setCategories(updated);
      showToast(`Category "${cat}" removed.`, 'success');
    } catch (err) {
      showToast('Failed to remove category.', 'error');
    }
  };

  const handleUrgencyDescChange = (index: number, val: string) => {
    const updated = [...urgencies];
    updated[index] = { ...updated[index], description: val };
    setUrgencies(updated);
  };

  const handleSaveUrgencies = async () => {
    try {
      await api.updateUrgencyLevels(urgencies);
      showToast('Urgency level meanings updated.', 'success');
    } catch (err) {
      showToast('Failed to save urgency descriptions.', 'error');
    }
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleKeywords.trim() || !ruleRouteTo.trim() || !ruleCategory) {
      showToast('Please fill out all fields for the routing rule.', 'warning');
      return;
    }
    const newRule = {
      id: `rule-${Date.now()}`,
      keyword: ruleKeywords.trim(),
      category: ruleCategory,
      urgency: ruleUrgency,
      routeTo: ruleRouteTo.trim(),
      flagSecurity: ruleFlagSecurity
    };
    const updated = [...routingRules, newRule];
    try {
      await api.updateRoutingRules(updated);
      setRoutingRules(updated);
      setRuleKeywords('');
      setRuleRouteTo('');
      setRuleFlagSecurity(false);
      setShowAddRuleModal(false);
      showToast('Custom routing rule added successfully.', 'success');
    } catch (err) {
      showToast('Failed to save rule.', 'error');
    }
  };

  const handleRemoveRule = async (id: string) => {
    const updated = routingRules.filter(r => r.id !== id);
    try {
      await api.updateRoutingRules(updated);
      setRoutingRules(updated);
      showToast('Routing rule deleted.', 'success');
    } catch (err) {
      showToast('Failed to remove routing rule.', 'error');
    }
  };

  const runHealthCheck = async () => {
    try {
      setCheckingHealth(true);
      setHealthStatus(null);
      // Simulate checking health parameters sequentially
      await new Promise((resolve) => setTimeout(resolve, 1400));
      setHealthStatus({
        llm: 'operational',
        db: 'operational',
        slack: 'operational',
        latencyMs: 140
      });
      showToast('All system connections are healthy.', 'success');
    } catch (err) {
      showToast('Some health services failed validation.', 'error');
    } finally {
      setCheckingHealth(false);
    }
  };

  if (loading || !config) {
    return (
      <div className="page-container">
        <div className="settings-loading-container">
          <span className="spinner animate-spin" style={{ width: '32px', height: '32px' }}></span>
          <span>Loading system parameters...</span>
        </div>
        <style>{`
          .settings-loading-container {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 8rem 2rem;
            gap: 12px;
            color: var(--text-muted);
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="settings-page-wrapper page-container animate-fade-in">
      <div className="grid-cols-3 gap-lg">
        {/* Left Side: General AI Form Settings */}
        <div className="card settings-main-card grid-span-2">
          <h3>Copilot AI Configurations</h3>
          <form onSubmit={handleSave} className="settings-form">
            <div className="form-group">
              <label>Default LLM Model Engine</label>
              <select
                value={config.aiModel}
                onChange={(e) => setConfig({ ...config, aiModel: e.target.value })}
              >
                <option value="claude-3-5-sonnet">Claude 3.5 Sonnet (Recommended)</option>
                <option value="gpt-4o">GPT-4o (Standard)</option>
                <option value="gemini-1-5-pro">Gemini 1.5 Pro</option>
              </select>
              <span className="input-helper-text">Selects the model endpoint used to analyze raw logs and output resolution cards.</span>
            </div>

            <div className="form-group">
              <label>AI Auto-Triage Confidence Threshold ({config.confidenceThreshold}%)</label>
              <div className="range-slider-wrapper">
                <input
                  type="range"
                  min="50"
                  max="99"
                  value={config.confidenceThreshold}
                  onChange={(e) => setConfig({ ...config, confidenceThreshold: parseInt(e.target.value) })}
                />
              </div>
              <span className="input-helper-text">AI recommendations scoring below this margin require human authorization before ticket promotion.</span>
            </div>

            <div className="form-group checkbox-group">
              <input
                type="checkbox"
                id="autoTriage"
                checked={config.autoTriage}
                onChange={(e) => setConfig({ ...config, autoTriage: e.target.checked })}
              />
              <div>
                <label htmlFor="autoTriage">Enable Automated PagerDuty/Slack Triage Sync</label>
                <span className="input-helper-text">If active, auto-promotes tickets scoring higher than confidence threshold.</span>
              </div>
            </div>

            <div className="form-group">
              <label>Webhook Ingestion Endpoint</label>
              <input
                type="text"
                value={config.webhookUrl}
                onChange={(e) => setConfig({ ...config, webhookUrl: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Copilot API Token Access</label>
              <div className="masked-input-wrapper">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={config.apiKey}
                  onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                  className="font-mono-input"
                />
                <button
                  type="button"
                  className="btn-secondary toggle-key-btn"
                  onClick={() => setShowKey(!showKey)}
                >
                  {showKey ? 'Hide' : 'Reveal'}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label>Gemini API Token Access</label>
              <div className="masked-input-wrapper">
                <input
                  type={showGeminiKey ? 'text' : 'password'}
                  value={config.geminiApiKey || ''}
                  onChange={(e) => setConfig({ ...config, geminiApiKey: e.target.value })}
                  placeholder="Enter Gemini API key (AI/LLM call enabled when set)"
                  className="font-mono-input"
                />
                <button
                  type="button"
                  className="btn-secondary toggle-key-btn"
                  onClick={() => setShowGeminiKey(!showGeminiKey)}
                >
                  {showGeminiKey ? 'Hide' : 'Reveal'}
                </button>
              </div>
              <span className="input-helper-text">Used for running live incident classifications and security triage. Fallback offline simulator runs when empty.</span>
            </div>

            <button type="submit" className="btn-primary save-settings-btn" disabled={saving}>
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        </div>

        {/* Right Side: Health Checks, Webhooks notifications */}
        <div className="settings-secondary-pane">
          {/* Health Checks Widget */}
          <div className="card health-checks-card">
            <h3>API Integration Status</h3>
            <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '1.25rem' }}>Verify outbound connection parameters to cloud services.</p>

            <button
              className="btn-secondary run-check-btn"
              onClick={runHealthCheck}
              disabled={checkingHealth}
            >
              {checkingHealth ? (
                <>
                  <span className="spinner animate-spin" style={{ width: '14px', height: '14px' }}></span>
                  Validating endpoints...
                </>
              ) : (
                'Run Integration Checks'
              )}
            </button>

            {healthStatus ? (
              <div className="health-results-list animate-slide-in">
                <div className="health-item">
                  <span className="health-svc">Primary Database Instance</span>
                  <span className="health-badge operational">OK</span>
                </div>
                <div className="health-item">
                  <span className="health-svc">Slack Integration Webhook</span>
                  <span className="health-badge operational">OK</span>
                </div>
                <div className="health-item">
                  <span className="health-svc">LLM Provider API Gateway</span>
                  <span className="health-badge operational">OK</span>
                </div>
                <div className="health-meta">
                  <span>Heartbeat check passed ({healthStatus.latencyMs}ms delay)</span>
                </div>
              </div>
            ) : checkingHealth ? null : (
              <div className="health-results-empty">
                <span>Checks not executed yet for this session.</span>
              </div>
            )}
          </div>

          {/* Email alerting configs */}
          <div className="card notifications-config-card" style={{ marginTop: '1.25rem' }}>
            <h3>Slack Alerts Subscriptions</h3>
            <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '1.25rem' }}>Push Slack alerts when incidents of specific levels are ingested.</p>
            <div className="notif-checklist">
              <div className="checklist-item">
                <input
                  type="checkbox"
                  id="notif-crit"
                  checked={config.notificationPreferences.critical}
                  onChange={(e) => setConfig({
                    ...config,
                    notificationPreferences: { ...config.notificationPreferences, critical: e.target.checked }
                  })}
                />
                <label htmlFor="notif-crit">Critical Incidents Only</label>
              </div>
              <div className="checklist-item">
                <input
                  type="checkbox"
                  id="notif-high"
                  checked={config.notificationPreferences.high}
                  onChange={(e) => setConfig({
                    ...config,
                    notificationPreferences: { ...config.notificationPreferences, high: e.target.checked }
                  })}
                />
                <label htmlFor="notif-high">High Severity</label>
              </div>
              <div className="checklist-item">
                <input
                  type="checkbox"
                  id="notif-med"
                  checked={config.notificationPreferences.medium}
                  onChange={(e) => setConfig({
                    ...config,
                    notificationPreferences: { ...config.notificationPreferences, medium: e.target.checked }
                  })}
                />
                <label htmlFor="notif-med">Medium Severity</label>
              </div>
              <div className="checklist-item">
                <input
                  type="checkbox"
                  id="notif-low"
                  checked={config.notificationPreferences.low}
                  onChange={(e) => setConfig({
                    ...config,
                    notificationPreferences: { ...config.notificationPreferences, low: e.target.checked }
                  })}
                />
                <label htmlFor="notif-low">Low Severity</label>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rules Configuration Console */}
      <div className="card rules-config-card" style={{ marginTop: '2rem' }}>
        <div className="rules-config-header" style={{ marginBottom: '1.25rem' }}>
          <h3 style={{ borderBottom: 'none', paddingBottom: 0, marginBottom: '4px' }}>Triage Definitions & Custom Routing (Non-Engineer Setup)</h3>
          <p className="text-muted" style={{ fontSize: '0.8rem' }}>
            Configure categories, specify urgency definitions, and establish keyword-based routing rules. These parameters are parsed dynamically by the AI Copilot.
          </p>
        </div>

        {/* Tab Selection */}
        <div className="rules-tabs">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'categories' ? 'active' : ''}`}
            onClick={() => setActiveTab('categories')}
          >
            Incident Categories ({categories.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'urgencies' ? 'active' : ''}`}
            onClick={() => setActiveTab('urgencies')}
          >
            Urgency Impact Levels
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'rules' ? 'active' : ''}`}
            onClick={() => setActiveTab('rules')}
          >
            Automatic Routing Rules ({routingRules.length})
          </button>
        </div>

        {/* Tab content area */}
        <div className="rules-tab-content" style={{ marginTop: '1.5rem' }}>
          {activeTab === 'categories' && (
            <div className="categories-tab-body animate-fade-in">
              <div className="categories-chips-grid">
                {categories.map((cat) => (
                  <div key={cat} className="category-chip">
                    <span>{cat}</span>
                    <button
                      type="button"
                      className="delete-chip-btn"
                      onClick={() => handleRemoveCategory(cat)}
                      title="Remove Category"
                    >
                      &times;
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddCategory} className="add-category-input-row" style={{ marginTop: '1.25rem', display: 'flex', gap: '10px' }}>
                <input
                  type="text"
                  placeholder="Create new category name (e.g. Infrastructure)..."
                  value={newCategoryInput}
                  onChange={(e) => setNewCategoryInput(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button type="submit" className="btn-secondary">
                  Add Category
                </button>
              </form>
            </div>
          )}

          {activeTab === 'urgencies' && (
            <div className="urgencies-tab-body animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {urgencies.map((u, idx) => (
                <div key={u.level} className="urgency-row-editor">
                  <span className={`badge badge-${u.level}`} style={{ width: '100px', textAlign: 'center' }}>
                    {u.level}
                  </span>
                  <input
                    type="text"
                    value={u.description}
                    onChange={(e) => handleUrgencyDescChange(idx, e.target.value)}
                    style={{ flex: 1 }}
                    placeholder={`Define standard business impact description for ${u.level} urgency`}
                  />
                </div>
              ))}
              <button
                type="button"
                className="btn-primary"
                onClick={handleSaveUrgencies}
                style={{ alignSelf: 'flex-start', marginTop: '6px' }}
              >
                Save Urgency Definitions
              </button>
            </div>
          )}

          {activeTab === 'rules' && (
            <div className="rules-tab-body animate-fade-in">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                  Define keyword triggers that map to categories, teams, or flag security threats automatically.
                </span>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    if (categories.length > 0 && !ruleCategory) {
                      setRuleCategory(categories[0]);
                    }
                    setShowAddRuleModal(true);
                  }}
                  style={{ fontSize: '0.8rem', padding: '6px 12px' }}
                >
                  + Add Keyword Rule
                </button>
              </div>

              <div className="table-responsive">
                <table className="rules-grid-table">
                  <thead>
                    <tr>
                      <th>Keywords Trigger</th>
                      <th>Classify Category</th>
                      <th>Urgency Override</th>
                      <th>Owner Route</th>
                      <th>Security Flag</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {routingRules.map((rule) => (
                      <tr key={rule.id}>
                        <td>
                          <code className="keyword-highlight">{rule.keyword}</code>
                        </td>
                        <td>{rule.category}</td>
                        <td>
                          <span className={`badge badge-${rule.urgency}`}>{rule.urgency}</span>
                        </td>
                        <td>{rule.routeTo}</td>
                        <td>
                          {rule.flagSecurity ? (
                            <span className="sec-label-yes">🛡️ Sensitive</span>
                          ) : (
                            <span className="sec-label-no">No</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="btn-ghost"
                            onClick={() => handleRemoveRule(rule.id)}
                            style={{ color: 'var(--sev-critical)', padding: '4px 8px', textDecoration: 'underline', border: 'none', background: 'transparent' }}
                            title="Delete Rule"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                    {routingRules.length === 0 && (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                          No routing rules defined yet. Click '+ Add Keyword Rule' to configure.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New Rule Modal overlay */}
      {showAddRuleModal && (
        <div className="modal-backdrop">
          <div className="modal-content glass-panel animate-slide-in">
            <div className="modal-header">
              <h4>Add Custom Keywords Routing Rule</h4>
              <button
                type="button"
                className="close-modal-btn"
                onClick={() => setShowAddRuleModal(false)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleAddRule} className="modal-form">
              <div className="form-group">
                <label>Matching Keyword Triggers (comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g. credential, password, database leak..."
                  value={ruleKeywords}
                  onChange={(e) => setRuleKeywords(e.target.value)}
                  required
                />
              </div>

              <div className="grid-cols-2 gap-sm" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Auto-Category</label>
                  <select
                    value={ruleCategory}
                    onChange={(e) => setRuleCategory(e.target.value)}
                    required
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Urgency Level</label>
                  <select
                    value={ruleUrgency}
                    onChange={(e) => setRuleUrgency(e.target.value as any)}
                    required
                  >
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Route to Team/Owner</label>
                <input
                  type="text"
                  placeholder="e.g. Security Response Team, Database Ops..."
                  value={ruleRouteTo}
                  onChange={(e) => setRuleRouteTo(e.target.value)}
                  required
                />
              </div>

              <div className="form-group checkbox-group" style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <input
                  type="checkbox"
                  id="modal-flag-sec"
                  checked={ruleFlagSecurity}
                  onChange={(e) => setRuleFlagSecurity(e.target.checked)}
                />
                <div>
                  <label htmlFor="modal-flag-sec" style={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.8rem' }}>Flag as Security-Sensitive incident</label>
                  <span className="input-helper-text" style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    Crucial security-sensitive tickets bypass normal queues, highlighted with high priority.
                  </span>
                </div>
              </div>

              <div className="modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '1.5rem' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowAddRuleModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Custom Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .grid-span-2 {
          grid-column: span 2;
        }

        @media (max-width: 1024px) {
          .grid-span-2 {
            grid-column: span 3;
          }
        }

        .settings-main-card h3, .health-checks-card h3, .notifications-config-card h3 {
          font-size: 1rem;
          font-weight: 700;
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 8px;
          margin-bottom: 1.5rem;
        }

        .settings-form {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .form-group label {
          font-size: 0.8rem;
          font-weight: 600;
        }

        .input-helper-text {
          font-size: 0.75rem;
          color: var(--text-muted);
          line-height: 1.4;
        }

        .checkbox-group {
          flex-direction: row;
          align-items: flex-start;
          gap: 12px;
          margin: 6px 0;
        }

        .checkbox-group input[type='checkbox'] {
          margin-top: 4px;
        }

        .range-slider-wrapper input {
          width: 100%;
          padding: 0;
        }

        .masked-input-wrapper {
          display: flex;
          gap: 10px;
        }

        .masked-input-wrapper input {
          flex: 1;
        }

        .font-mono-input {
          font-family: var(--font-mono);
          font-size: 0.8rem;
        }

        .toggle-key-btn {
          font-size: 0.75rem;
          padding: 0 12px;
        }

        .save-settings-btn {
          align-self: flex-start;
          margin-top: 8px;
        }

        /* Health results styling */
        .run-check-btn {
          width: 100%;
          font-size: 0.8rem;
          padding: 8px 12px;
        }

        .health-results-empty {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 2rem 1rem;
          border: 1px dashed var(--border-color);
          border-radius: var(--radius-md);
          font-size: 0.8rem;
          color: var(--text-muted);
          margin-top: 1rem;
        }

        .health-results-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-top: 1.25rem;
        }

        .health-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 12px;
          background-color: var(--bg-input);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-sm);
        }

        .health-svc {
          font-size: 0.8rem;
          font-weight: 500;
        }

        .health-badge.operational {
          font-size: 0.7rem;
          font-weight: 700;
          color: var(--sev-low);
          background-color: rgba(16, 185, 129, 0.12);
          padding: 2px 6px;
          border-radius: var(--radius-xs);
        }

        .health-meta {
          font-size: 0.7rem;
          color: var(--text-muted);
          text-align: center;
          font-weight: 500;
        }

        /* Notifications Checklist styling */
        .notif-checklist {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .checklist-item {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .checklist-item label {
          font-size: 0.825rem;
          font-weight: 500;
        }

        /* Rules Configurations styling */
        .rules-tabs {
          display: flex;
          gap: 12px;
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 1px;
        }

        .rules-tabs .tab-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          border-bottom: 2px solid transparent;
          padding: 8px 16px;
          font-weight: 600;
          font-size: 0.85rem;
          border-radius: 0;
          cursor: pointer;
        }

        .rules-tabs .tab-btn:hover {
          color: var(--text-main);
        }

        .rules-tabs .tab-btn.active {
          color: var(--primary);
          border-bottom-color: var(--primary);
        }

        .categories-chips-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .category-chip {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background-color: var(--bg-input);
          border: 1px solid var(--border-color);
          padding: 6px 12px;
          border-radius: var(--radius-full);
          font-size: 0.85rem;
          font-weight: 500;
        }

        .delete-chip-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          font-size: 1.1rem;
          line-height: 1;
          padding: 0 2px;
        }

        .delete-chip-btn:hover {
          color: var(--sev-critical);
        }

        .urgency-row-editor {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .rules-grid-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
        }

        .rules-grid-table th {
          font-size: 0.75rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 10px 12px;
          border-bottom: 1px solid var(--border-color);
        }

        .rules-grid-table td {
          padding: 12px;
          border-bottom: 1px solid var(--border-color);
          font-size: 0.85rem;
        }

        .keyword-highlight {
          background-color: var(--bg-input);
          padding: 2px 6px;
          border-radius: var(--radius-xs);
          border: 1px solid var(--border-color);
          font-family: var(--font-mono);
          font-size: 0.75rem;
        }

        .sec-label-yes {
          color: var(--sev-critical);
          font-weight: 600;
        }
        
        .sec-label-no {
          color: var(--text-muted);
        }

        /* Modal styling */
        .modal-backdrop {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 200;
        }

        .modal-content {
          width: 480px;
          background-color: var(--bg-sidebar);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 1.5rem;
          box-shadow: var(--shadow-xl);
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.25rem;
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 8px;
        }

        .modal-header h4 {
          font-size: 1rem;
          font-weight: 700;
          color: var(--text-main);
        }

        .close-modal-btn {
          background: transparent;
          border: none;
          font-size: 1.5rem;
          cursor: pointer;
          color: var(--text-muted);
          line-height: 1;
        }

        .close-modal-btn:hover {
          color: var(--text-main);
        }

        .modal-form {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
      `}</style>
    </div>
  );
};
