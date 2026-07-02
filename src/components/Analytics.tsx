import React, { useState, useEffect } from 'react';
import { api } from '../api';

export const Analytics: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('7d');

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        setLoading(true);
        const res = await api.getAnalytics();
        setData(res);
      } catch (err) {
        console.error('Failed to load analytics', err);
      } finally {
        setLoading(false);
      }
    };
    loadAnalytics();
  }, [timeframe]);

  if (loading) {
    return (
      <div className="page-container">
        <div className="analytics-loading-container">
          <span className="spinner animate-spin" style={{ width: '32px', height: '32px' }}></span>
          <span>Aggregating incident historical metrics...</span>
        </div>
        <style>{`
          .analytics-loading-container {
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

  // MTTR Line Chart Coordinates
  // We mock a points curve over 6 intervals
  const linePoints = [
    { x: 30, y: 120, label: 'Mon', value: '4.2h' },
    { x: 110, y: 90, label: 'Tue', value: '3.1h' },
    { x: 190, y: 105, label: 'Wed', value: '3.6h' },
    { x: 270, y: 60, label: 'Thu', value: '2.0h' },
    { x: 350, y: 80, label: 'Fri', value: '2.8h' },
    { x: 430, y: 40, label: 'Sat', value: '1.4h' },
    { x: 510, y: 55, label: 'Sun', value: '1.9h' }
  ];

  // Generate SVG path string for line
  const dPath = linePoints.reduce((acc, p, i) => {
    return i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
  }, '');

  // Generate area path closed to bottom (y=150)
  const dAreaPath = `${dPath} L 510 150 L 30 150 Z`;

  return (
    <div className="analytics-page-wrapper page-container animate-fade-in">
      {/* Timeframe selectors and general info */}
      <div className="card analytics-controls-card">
        <div className="analytics-controls-header">
          <div>
            <h2>Resolution & Operational Efficiency</h2>
            <p className="text-muted">Review MTTR, triage accuracy, and telemetry workloads</p>
          </div>
          <div className="timeframe-buttons">
            <button className={`btn-secondary ${timeframe === '7d' ? 'active-timeframe' : ''}`} onClick={() => setTimeframe('7d')}>7 Days</button>
            <button className={`btn-secondary ${timeframe === '30d' ? 'active-timeframe' : ''}`} onClick={() => setTimeframe('30d')}>30 Days</button>
            <button className={`btn-secondary ${timeframe === '90d' ? 'active-timeframe' : ''}`} onClick={() => setTimeframe('90d')}>90 Days</button>
          </div>
        </div>
      </div>

      {/* Analytics KPI metrics cards */}
      <div className="grid-cols-3 gap-md">
        <div className="card performance-kpi-card">
          <span className="kpi-label">Average Response Invalidation (AI vs Manual)</span>
          <div className="kpi-value-row">
            <div className="kpi-block">
              <span className="kpi-subtext">AI Triage</span>
              <span className="kpi-val highlight-green">4.8m</span>
            </div>
            <div className="kpi-divider"></div>
            <div className="kpi-block">
              <span className="kpi-subtext">Human Lead</span>
              <span className="kpi-val">42.5m</span>
            </div>
          </div>
          <span className="kpi-growth-text">88.7% improvement in response invalidation speeds</span>
        </div>

        <div className="card performance-kpi-card">
          <span className="kpi-label">AI False Positive Escape Rate</span>
          <div className="kpi-value-row">
            <div className="kpi-block">
              <span className="kpi-val highlight-blue">1.4%</span>
            </div>
          </div>
          <span className="kpi-growth-text">Only 2 overrides required out of 147 tickets</span>
        </div>

        <div className="card performance-kpi-card">
          <span className="kpi-label">Triage Classification Accuracy</span>
          <div className="kpi-value-row">
            <div className="kpi-block">
              <span className="kpi-val highlight-violet">93.4%</span>
            </div>
          </div>
          <span className="kpi-growth-text">Exceeds service level target (90.0% SLA)</span>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid-cols-2 gap-lg">
        {/* Chart 1: Line Area MTTR Trends */}
        <div className="card chart-panel">
          <div className="chart-header">
            <h3>MTTR Trend (hours)</h3>
            <span className="text-muted" style={{ fontSize: '0.8rem' }}>Lower is better</span>
          </div>
          <div className="chart-body mttr-line-body">
            {/* Custom SVG Line Chart */}
            <div className="svg-line-container">
              <svg width="100%" height="180" viewBox="0 0 540 180" preserveAspectRatio="none">
                {/* Grid lines */}
                <line x1="30" y1="30" x2="510" y2="30" stroke="var(--border-color)" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="30" y1="90" x2="510" y2="90" stroke="var(--border-color)" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="30" y1="150" x2="510" y2="150" stroke="var(--border-color)" strokeWidth="1" />

                {/* Filled Gradient Area */}
                <path d={dAreaPath} fill="url(#area-gradient)" opacity="0.15" />

                {/* Line Path */}
                <path d={dPath} fill="none" stroke="var(--primary)" strokeWidth="3" />

                {/* Data point circles and values */}
                {linePoints.map((p, idx) => (
                  <g key={idx}>
                    <circle cx={p.x} cy={p.y} r="5" fill="var(--bg-card)" stroke="var(--primary)" strokeWidth="2" />
                    <text x={p.x} y={p.y - 12} textAnchor="middle" fill="var(--text-main)" fontSize="10" fontWeight="600">
                      {p.value}
                    </text>
                    <text x={p.x} y="170" textAnchor="middle" fill="var(--text-muted)" fontSize="11" fontWeight="600">
                      {p.label}
                    </text>
                  </g>
                ))}

                {/* Definitions for Gradients */}
                <defs>
                  <linearGradient id="area-gradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </div>
        </div>

        {/* Chart 2: Accuracy per microservice bar lines */}
        <div className="card chart-panel">
          <div className="chart-header">
            <h3>Triage Classification Accuracy by Service</h3>
            <span className="text-muted" style={{ fontSize: '0.8rem' }}>AI Matching rate</span>
          </div>
          <div className="chart-body service-accuracy-body">
            <div className="accuracy-bars-list">
              {data.triageAccuracy.map((svc: any, idx: number) => (
                <div key={idx} className="accuracy-item">
                  <div className="accuracy-meta">
                    <span className="accuracy-svc-name">{svc.label}</span>
                    <span className="accuracy-svc-val">{svc.value}%</span>
                  </div>
                  <div className="accuracy-bar-track">
                    <div
                      className="accuracy-bar-fill"
                      style={{
                        width: `${svc.value}%`,
                        backgroundColor: svc.value > 92 ? 'var(--sev-low)' : 'var(--primary)'
                      }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .analytics-controls-card {
          padding: 1.25rem 1.5rem;
        }

        .analytics-controls-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .analytics-controls-header h2 {
          font-size: 1.2rem;
          font-weight: 700;
        }

        .timeframe-buttons {
          display: flex;
          gap: 8px;
        }

        .timeframe-buttons button {
          font-size: 0.8rem;
          padding: 6px 14px;
        }

        .timeframe-buttons button.active-timeframe {
          background-color: var(--primary);
          color: var(--text-inverse);
          border-color: var(--primary);
        }

        /* KPI Cards */
        .performance-kpi-card {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .kpi-label {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .kpi-value-row {
          display: flex;
          align-items: center;
          gap: 20px;
          margin: 4px 0;
        }

        .kpi-block {
          display: flex;
          flex-direction: column;
        }

        .kpi-val {
          font-size: 2rem;
          font-weight: 700;
          color: var(--text-main);
          line-height: 1;
        }

        .highlight-green { color: var(--sev-low); }
        .highlight-blue { color: var(--secondary); }
        .highlight-violet { color: var(--primary); }

        .kpi-subtext {
          font-size: 0.7rem;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          margin-bottom: 2px;
        }

        .kpi-divider {
          width: 1px;
          height: 35px;
          background-color: var(--border-color);
        }

        .kpi-growth-text {
          font-size: 0.75rem;
          color: var(--text-muted);
          font-weight: 500;
        }

        /* Line Chart SVG */
        .mttr-line-body {
          display: flex;
          align-items: center;
          justify-content: center;
          padding-bottom: 12px;
        }

        .svg-line-container {
          width: 100%;
          padding: 10px 10px 0 10px;
        }

        /* Microservices list bars */
        .service-accuracy-body {
          display: flex;
          flex-direction: column;
          justify-content: center;
          width: 100%;
          min-height: 200px;
        }

        .accuracy-bars-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
          width: 100%;
        }

        .accuracy-item {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .accuracy-meta {
          display: flex;
          justify-content: space-between;
          font-size: 0.8rem;
          font-weight: 600;
        }

        .accuracy-svc-name {
          color: var(--text-main);
        }

        .accuracy-svc-val {
          color: var(--text-muted);
        }

        .accuracy-bar-track {
          width: 100%;
          height: 8px;
          background-color: var(--bg-input);
          border-radius: var(--radius-full);
          overflow: hidden;
        }

        .accuracy-bar-fill {
          height: 100%;
          border-radius: var(--radius-full);
          transition: width var(--transition-normal);
        }
      `}</style>
    </div>
  );
};
