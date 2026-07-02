import React, { useState, useEffect } from 'react';
import { api } from '../api';
import type { KBArticle } from '../api';
import { useToast } from './Toast';

export const KnowledgeBase: React.FC = () => {
  const [articles, setArticles] = useState<KBArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeArticle, setActiveArticle] = useState<KBArticle | null>(null);

  // Write new article state
  const [showCreateDrawer, setShowCreateDrawer] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Database');
  const [newContent, setNewContent] = useState('');
  const [newTags, setNewTags] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();

  const loadArticles = async () => {
    try {
      setLoading(true);
      const res = await api.getKBArticles();
      setArticles(res);
    } catch (err) {
      showToast('Failed to retrieve knowledge directory.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArticles();
  }, []);

  // Vote helpfulness
  const handleVoteHelpful = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updated = await api.voteKBArticle(id);
      setArticles((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      if (activeArticle && activeArticle.id === id) {
        setActiveArticle(updated);
      }
      showToast('Thank you for your feedback!', 'success');
    } catch (err) {
      showToast('Failed to submit vote.', 'error');
    }
  };

  // Submit new article
  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) {
      showToast('Please fill out required fields.', 'warning');
      return;
    }

    try {
      setSubmitting(true);
      const tagsArray = newTags
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0);

      const created = await api.createKBArticle({
        title: newTitle,
        category: newCategory,
        content: newContent,
        tags: tagsArray,
        author: 'John Doe'
      });

      setArticles((prev) => [created, ...prev]);
      setShowCreateDrawer(false);
      setNewTitle('');
      setNewContent('');
      setNewTags('');
      showToast('New knowledge article published.', 'success');
    } catch (err) {
      showToast('Failed to publish article.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter Categories
  const categories = ['All', 'Database', 'Cache', 'Integrations', 'Security'];

  const filteredArticles = articles.filter((article) => {
    const matchesSearch =
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory = selectedCategory === 'All' || article.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="kb-page-wrapper page-container animate-fade-in">
      {/* If view is Article Reader */}
      {activeArticle ? (
        <div className="card article-reader animate-slide-in">
          <div className="reader-header">
            <button className="btn-secondary back-btn" onClick={() => setActiveArticle(null)}>
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Directory
            </button>
            <div className="helpful-stats">
              <span>Was this helpful?</span>
              <button className="btn-secondary vote-btn" onClick={(e) => handleVoteHelpful(activeArticle.id, e)}>
                👍 Useful ({activeArticle.helpfulCount})
              </button>
            </div>
          </div>

          <div className="article-meta-info">
            <span className="badge badge-low">{activeArticle.category}</span>
            <span className="article-author-date">
              By {activeArticle.author} • Published on {new Date(activeArticle.createdAt).toLocaleDateString()}
            </span>
          </div>

          <h1 className="article-title">{activeArticle.title}</h1>

          <div className="article-body-content">
            {activeArticle.content.split('\n\n').map((block, idx) => {
              if (block.startsWith('###')) {
                return <h3 key={idx} className="reader-h3">{block.replace('###', '').trim()}</h3>;
              }
              if (block.startsWith('1.') || block.startsWith('-')) {
                return (
                  <ul key={idx} className="reader-ul">
                    {block.split('\n').map((li, lIdx) => (
                      <li key={lIdx}>{li.replace(/^(\d+\.|\-)\s*/, '')}</li>
                    ))}
                  </ul>
                );
              }
              if (block.startsWith('```')) {
                const codeLines = block.split('\n').filter((line) => !line.startsWith('```'));
                return (
                  <pre key={idx} className="reader-pre">
                    <code>{codeLines.join('\n')}</code>
                  </pre>
                );
              }
              return <p key={idx} className="reader-p">{block}</p>;
            })}
          </div>

          <div className="article-tags-footer">
            {activeArticle.tags.map((t, i) => (
              <span key={i} className="kb-tag">#{t}</span>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Main search and tab filters */}
          <div className="card kb-controls-card">
            <div className="kb-controls-row">
              <div className="kb-search-field">
                <input
                  type="text"
                  placeholder="Search articles by title, tag, content diagnostics..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button className="btn-primary write-article-btn" onClick={() => setShowCreateDrawer(true)}>
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Write Article
              </button>
            </div>

            {/* Category tabs */}
            <div className="kb-tabs-row">
              {categories.map((cat) => (
                <button
                  key={cat}
                  className={`kb-tab-btn ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Articles directory grid */}
          {loading ? (
            <div className="kb-loading-container">
              <span className="spinner animate-spin" style={{ width: '32px', height: '32px' }}></span>
              <span>Loading knowledge assets...</span>
            </div>
          ) : filteredArticles.length === 0 ? (
            <div className="empty-state-card card">
              <h3>No articles match query</h3>
              <p>Try searching different tags, or publish a new operational runbook.</p>
            </div>
          ) : (
            <div className="kb-grid grid-cols-3 gap-md">
              {filteredArticles.map((art) => (
                <div
                  key={art.id}
                  className="card card-hover kb-article-card"
                  onClick={() => setActiveArticle(art)}
                >
                  <div className="kb-card-header">
                    <span className="badge badge-low">{art.category}</span>
                    <span className="kb-helpful-score">👍 {art.helpfulCount}</span>
                  </div>
                  <h3 className="kb-card-title">{art.title}</h3>
                  <p className="kb-card-snippet truncate-snippet">
                    {art.content.replace(/[#*`]/g, '').slice(0, 140)}...
                  </p>
                  <div className="kb-card-footer">
                    <span className="kb-card-date">{new Date(art.createdAt).toLocaleDateString()}</span>
                    <span className="kb-card-author">By {art.author}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Write Article Drawer overlay */}
      <div className={`details-drawer glass-panel ${showCreateDrawer ? 'open' : ''}`}>
        <div className="drawer-header">
          <div className="drawer-title-group">
            <span className="drawer-ticket-id">New Runbook</span>
            <h2>Publish Reference Runbook</h2>
          </div>
          <button className="btn-ghost close-drawer-btn" onClick={() => setShowCreateDrawer(false)}>
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="drawer-body">
          <form className="create-article-form" onSubmit={handleCreateArticle}>
            <div className="prop-item">
              <label>Article Title</label>
              <input
                type="text"
                placeholder="e.g. Scaling Auth service Postgres pools"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
            </div>

            <div className="prop-item">
              <label>Category</label>
              <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                <option value="Database">Database</option>
                <option value="Cache">Cache</option>
                <option value="Integrations">Integrations</option>
                <option value="Security">Security</option>
              </select>
            </div>

            <div className="prop-item">
              <label>Content (supports markdown line blocks)</label>
              <textarea
                placeholder="Diagnostic steps... 
### Action:
1. Close rows.
```sql
SELECT * from pg_stat;
```"
                rows={12}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                required
              />
            </div>

            <div className="prop-item">
              <label>Tags (comma separated)</label>
              <input
                type="text"
                placeholder="postgres, connection, pool"
                value={newTags}
                onChange={(e) => setNewTags(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-primary submit-article-btn" disabled={submitting}>
              {submitting ? 'Publishing...' : 'Publish Article'}
            </button>
          </form>
        </div>
      </div>

      <style>{`
        .kb-controls-card {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
          padding: 1.25rem;
        }

        .kb-controls-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 1.5rem;
        }

        .kb-search-field {
          flex: 1;
        }

        .kb-search-field input {
          width: 100%;
        }

        .kb-tabs-row {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .kb-tab-btn {
          font-size: 0.8rem;
          padding: 6px 14px;
          border-radius: var(--radius-full);
          border: 1px solid var(--border-color);
          background-color: var(--bg-card);
          color: var(--text-muted);
        }

        .kb-tab-btn:hover {
          color: var(--text-main);
          border-color: var(--text-muted);
        }

        .kb-tab-btn.active {
          background-color: var(--primary);
          color: var(--text-inverse);
          border-color: var(--primary);
        }

        .kb-loading-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 4rem 2rem;
          gap: 12px;
          color: var(--text-muted);
        }

        /* KB Grid Cards */
        .kb-grid {
          width: 100%;
        }

        .kb-article-card {
          cursor: pointer;
          display: flex;
          flex-direction: column;
          gap: 12px;
          min-height: 200px;
        }

        .kb-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .kb-helpful-score {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-muted);
        }

        .kb-card-title {
          font-size: 1rem;
          font-weight: 700;
          color: var(--text-main);
          line-height: 1.4;
          flex-shrink: 0;
        }

        .kb-card-snippet {
          font-size: 0.825rem;
          color: var(--text-muted);
          line-height: 1.5;
          flex: 1;
        }

        .truncate-snippet {
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .kb-card-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.75rem;
          color: var(--text-muted);
          border-top: 1px solid var(--border-color);
          padding-top: 10px;
          margin-top: auto;
        }

        /* Reader Mode */
        .article-reader {
          padding: 2rem;
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .reader-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .back-btn {
          font-size: 0.8rem;
        }

        .helpful-stats {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 0.8rem;
          color: var(--text-muted);
          font-weight: 500;
        }

        .vote-btn {
          font-size: 0.8rem;
          padding: 4px 10px;
        }

        .article-meta-info {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 0.8rem;
          color: var(--text-muted);
        }

        .article-title {
          font-size: 1.8rem;
          font-weight: 800;
          color: var(--text-main);
          line-height: 1.3;
          letter-spacing: -0.02em;
        }

        .article-body-content {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
          color: var(--text-main);
          font-size: 0.95rem;
          line-height: 1.7;
        }

        .reader-h3 {
          font-size: 1.2rem;
          font-weight: 700;
          margin-top: 1rem;
        }

        .reader-p {
          text-align: justify;
        }

        .reader-ul {
          padding-left: 20px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .reader-pre {
          background-color: var(--bg-input);
          border: 1px solid var(--border-color);
          padding: 14px;
          border-radius: var(--radius-md);
          overflow-x: auto;
        }

        .reader-pre code {
          font-family: var(--font-mono);
          font-size: 0.8rem;
          color: var(--text-main);
        }

        .article-tags-footer {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 1rem;
          border-top: 1px solid var(--border-color);
          padding-top: 1rem;
        }

        .kb-tag {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--primary);
        }

        /* Form styling */
        .create-article-form {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .create-article-form textarea {
          width: 100%;
          resize: none;
        }

        .submit-article-btn {
          align-self: flex-start;
          margin-top: 8px;
        }
      `}</style>
    </div>
  );
};
