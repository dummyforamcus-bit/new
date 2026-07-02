export interface Incident {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'investigating' | 'mitigated' | 'resolved';
  service: string;
  timestamp: string;
  description: string;
  rootCause?: string;
  resolution?: string;
  confidence?: number;
}

export interface TicketEvent {
  id: string;
  timestamp: string;
  author: string;
  action: string;
  note?: string;
}

export interface Ticket {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'investigating' | 'mitigated' | 'resolved';
  service: string;
  description: string;
  createdAt: string;
  assignedTo: string;
  logsAnalyzed?: string;
  summary?: string;
  rootCause?: string;
  resolution?: string;
  confidence?: number;
  history: TicketEvent[];
}

export interface KBArticle {
  id: string;
  title: string;
  category: string;
  content: string;
  tags: string[];
  createdAt: string;
  author: string;
  helpfulCount: number;
}

export interface ChatStep {
  label: string;
  status: 'pending' | 'running' | 'done' | 'error';
}

export interface AIResponseCard {
  classification: string;
  summary: string;
  rootCause: string;
  resolution: string;
  confidence: number;
  sources: string[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  message: string;
  timestamp: string;
  fileName?: string;
  fileSize?: string;
  steps?: ChatStep[];
  responseCard?: AIResponseCard;
}

export interface RoutingRule {
  id: string;
  keyword: string;
  category: string;
  urgency: 'critical' | 'high' | 'medium' | 'low';
  routeTo: string;
  flagSecurity: boolean;
}

export interface UrgencyLevel {
  level: 'critical' | 'high' | 'medium' | 'low';
  description: string;
}

export interface TriagedTicket {
  description: string;
  classification: string;
  urgency: 'critical' | 'high' | 'medium' | 'low';
  reasoning: string;
  suggestedFirstResponse: string;
  routingDestination: string;
  isSecuritySensitive: boolean;
  confidence: number;
}

export interface SettingsConfig {
  aiModel: string;
  confidenceThreshold: number;
  autoTriage: boolean;
  webhookUrl: string;
  apiKey: string;
  geminiApiKey?: string;
  alertEmail: string;
  notificationPreferences: {
    critical: boolean;
    high: boolean;
    medium: boolean;
    low: boolean;
  };
}


// Initial Database Data
const INITIAL_TICKETS: Ticket[] = [
  {
    id: 'INC-4029',
    title: 'PostgreSQL Connection Timeout Spillover',
    severity: 'critical',
    status: 'investigating',
    service: 'db-primary',
    description: 'Postgres instances rejecting connections on port 5432 after max_connections exceeded. Caused by connection pool leak in Auth API server replicas.',
    createdAt: '2026-07-02T16:45:00Z',
    assignedTo: 'Sarah Connor',
    logsAnalyzed: 'pg_log_2026-07-02.log',
    summary: 'Database connection limit exceeded due to an Auth API server connection pool leak under spike load.',
    rootCause: 'The auth service fails to release connections back to the Pool in /v1/auth/refresh endpoints under high error rates.',
    resolution: 'Scale down auth service replicas temporarily, run client kill commands on pg_stat_activity, deploy auth service hotfix v2.14.3 to dispose connections properly on finally blocks.',
    confidence: 94,
    history: [
      { id: '1', timestamp: '2026-07-02T16:45:00Z', author: 'AI Copilot', action: 'Created incident ticket automatically from Slack webhook.' },
      { id: '2', timestamp: '2026-07-02T16:50:00Z', author: 'System', action: 'Assigned to Sarah Connor.' },
      { id: '3', timestamp: '2026-07-02T17:10:00Z', author: 'Sarah Connor', action: 'Investigating database performance metrics.' }
    ]
  },
  {
    id: 'INC-3982',
    title: 'Auth Service Latency Anomaly',
    severity: 'high',
    status: 'open',
    service: 'auth-service',
    description: 'P99 response times spiked to 8.4s. Token validation endpoints timeout. Internal redis cache cluster experiencing high CPU usage.',
    createdAt: '2026-07-02T18:12:00Z',
    assignedTo: 'Alex Mercer',
    logsAnalyzed: 'auth-service-stdout.log',
    summary: 'Redis session cache experiencing CPU saturation, driving JWT validation timeouts.',
    rootCause: 'Sudden brute-force login attempts causing massive cache misses and subsequent database query serialization queues.',
    resolution: 'Enable rate limiting on login routes. Add temporary cloudflare rule blocking subnet 185.220.101.0/24.',
    confidence: 88,
    history: [
      { id: '1', timestamp: '2026-07-02T18:12:00Z', author: 'AI Copilot', action: 'Created incident ticket after P99 latency alerts triggered.' }
    ]
  },
  {
    id: 'INC-3810',
    title: 'Payment Gateway Webhook Retries Exhausted',
    severity: 'medium',
    status: 'mitigated',
    service: 'stripe-integration',
    description: 'Stripe webhook signature validation failing intermittently. Webhook deliveries retrying repeatedly, bloating payload log sizes.',
    createdAt: '2026-07-01T22:30:00Z',
    assignedTo: 'Emily Watson',
    logsAnalyzed: 'stripe_webhook_err.json',
    summary: 'Stripe webhook events dropping due to key rotation mismatch in staging environment config sync.',
    rootCause: 'Webhook secret rotated in Stripe console but secondary Kubernetes secret manifest not updated automatically.',
    resolution: 'Manually updated Kubernetes secret stripe-webhook-key with latest key. Verified incoming signing headers pass.',
    confidence: 97,
    history: [
      { id: '1', timestamp: '2026-07-01T22:30:00Z', author: 'AI Copilot', action: 'Identified Stripe webhook signature verification error.' },
      { id: '2', timestamp: '2026-07-01T23:00:00Z', author: 'Emily Watson', action: 'Applied hotfix secret. Status set to Mitigated.' }
    ]
  },
  {
    id: 'INC-3741',
    title: 'Stale Static Assets on CDN Edge Cache',
    severity: 'low',
    status: 'resolved',
    service: 'cdn-assets',
    description: 'Users report updated dashboard icons not loading. CSS assets serving version hash older than current deployment.',
    createdAt: '2026-06-30T10:15:00Z',
    assignedTo: 'DevOps Automated',
    logsAnalyzed: 'cdn-purge-pipeline.log',
    summary: 'CDN Cache purging step was skipped in CI/CD pipeline due to token expiry.',
    rootCause: 'CI purge token expired on June 30th. Fastly API returned 403 Forbidden on cache invalidation webhook.',
    resolution: 'Rotated token in CI env settings. Purged Fastly cache for dashboard assets manually.',
    confidence: 100,
    history: [
      { id: '1', timestamp: '2026-06-30T10:15:00Z', author: 'AI Copilot', action: 'Identified CDN purge error in GitHub Actions logs.' },
      { id: '2', timestamp: '2026-06-30T10:30:00Z', author: 'DevOps Automated', action: 'Automated script rotated token and ran cache invalidation. Status set to Resolved.' }
    ]
  }
];

const INITIAL_KB: KBArticle[] = [
  {
    id: 'KB-1001',
    title: 'Resolving Postgres connection leaks in Node/Go clients',
    category: 'Database',
    content: `When microservices encounter high volume, connection pool leaks can quickly trigger "max_connections exceeded" in PostgreSQL database. 

### Diagnostics:
Run the following SQL check on pg_stat_activity:
\`\`\`sql
SELECT state, count(*) 
FROM pg_stat_activity 
GROUP BY state;
\`\`\`
If you see hundreds of 'idle' or 'idle in transaction' connections from specific app IPs, a connection pool leak is occurring.

### Remediation:
1. Ensure connection clients are returned in a \`finally\` block.
2. In Go, always close rows: \`defer rows.Close()\` immediately after checking error.
3. Keep \`maxConnections\` setting aligned with postgres capabilities (e.g. \`maxConnections: 10\` or \`20\` per replica, rather than \`100\`).`,
    tags: ['postgres', 'connection-leak', 'go', 'node-pg'],
    createdAt: '2026-05-15T09:00:00Z',
    author: 'Sarah Connor',
    helpfulCount: 42
  },
  {
    id: 'KB-1002',
    title: 'Stripe Webhook Signature Verification Troubleshooting',
    category: 'Integrations',
    content: `To prevent replay attacks, Stripe signs webhook events. Signature failure typically occurs due to mismatched endpoints or rotated signing secrets.

### How to debug:
1. Verify endpoint secret in local config matches the webhook ID in Stripe Dashboard.
2. Check timestamp tollerance. Stripe signs payload with timestamp. If systems clocks are off by >5 minutes, validation fails. Use NTP daemon.
3. Grab raw body exactly as received. Do not use parse json middlewares beforehand. Use raw body buffers.`,
    tags: ['stripe', 'webhooks', 'security', 'api'],
    createdAt: '2026-06-10T14:20:00Z',
    author: 'Emily Watson',
    helpfulCount: 28
  },
  {
    id: 'KB-1003',
    title: 'Redis Cluster CPU Spike Mitigation',
    category: 'Cache',
    content: `Under high load, Redis CPU usage might jump to 100%, causing application connection timeouts.

### Action Plan:
1. Check slow queries: Run \`SLOWLOG GET 30\` in Redis CLI.
2. Check for keys usage: Avoid running keys check command \`KEYS *\` in production; use \`SCAN\` instead.
3. Evaluate caching strategy: Look for hot keys. Use replication nodes to spread read traffic.`,
    tags: ['redis', 'performance', 'hot-key', 'cache'],
    createdAt: '2026-06-18T11:05:00Z',
    author: 'Alex Mercer',
    helpfulCount: 31
  }
];

const INITIAL_SETTINGS: SettingsConfig = {
  aiModel: 'claude-3-5-sonnet',
  confidenceThreshold: 85,
  autoTriage: true,
  webhookUrl: 'https://api.copilot.enterprise.io/v1/webhook',
  apiKey: 'copilot_live_948f2a1bce930d472c918ef',
  alertEmail: 'devops-triage@company.com',
  notificationPreferences: {
    critical: true,
    high: true,
    medium: true,
    low: false
  }
};

// State Helper Functions using LocalStorage for true persistence
const getStoredData = <T>(key: string, defaultValue: T): T => {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : defaultValue;
  } catch (e) {
    return defaultValue;
  }
};

const setStoredData = <T>(key: string, data: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to store state:', e);
  }
};

const INITIAL_CATEGORIES: string[] = ['Database', 'Auth / Access', 'Billing', 'Frontend / UI', 'Network / CDN', 'Integrations'];

const INITIAL_URGENCIES: UrgencyLevel[] = [
  { level: 'critical', description: 'Complete service outage or severe security/data integrity breach.' },
  { level: 'high', description: 'Core functionality degraded or significant security alert.' },
  { level: 'medium', description: 'Non-critical functionality affected or customer billing inquiry.' },
  { level: 'low', description: 'Minor UI glitch, cosmetic issue, or routine maintenance request.' }
];

const INITIAL_RULES: RoutingRule[] = [
  {
    id: 'rule-1',
    keyword: 'credential, password, private key, secret, token, access key',
    category: 'Auth / Access',
    urgency: 'critical',
    routeTo: 'Security Incident Response Team',
    flagSecurity: true
  },
  {
    id: 'rule-2',
    keyword: 'brute, mfa, unauthorized, login',
    category: 'Auth / Access',
    urgency: 'high',
    routeTo: 'Identity Team',
    flagSecurity: true
  },
  {
    id: 'rule-3',
    keyword: 'leak, exposure, public, unsecured',
    category: 'Auth / Access',
    urgency: 'critical',
    routeTo: 'Security Compliance',
    flagSecurity: true
  },
  {
    id: 'rule-4',
    keyword: 'billing, stripe, invoice, payment',
    category: 'Billing',
    urgency: 'medium',
    routeTo: 'Finance Team',
    flagSecurity: false
  },
  {
    id: 'rule-5',
    keyword: 'latency, slow, timeout, db, postgres',
    category: 'Database',
    urgency: 'high',
    routeTo: 'Database SREs',
    flagSecurity: false
  }
];

// Database instances
let ticketsDb: Ticket[] = getStoredData('copilot_tickets', INITIAL_TICKETS);
let kbDb: KBArticle[] = getStoredData('copilot_kb', INITIAL_KB);
let settingsDb: SettingsConfig = getStoredData('copilot_settings', INITIAL_SETTINGS);
let categoriesDb: string[] = getStoredData('copilot_categories', INITIAL_CATEGORIES);
let urgenciesDb: UrgencyLevel[] = getStoredData('copilot_urgencies', INITIAL_URGENCIES);
let rulesDb: RoutingRule[] = getStoredData('copilot_rules', INITIAL_RULES);

// --- API Service Interfaces ---

export const api = {
  // Fetch Tickets
  getTickets: async (): Promise<Ticket[]> => {
    await new Promise((resolve) => setTimeout(resolve, 600)); // Latency Simulation
    return [...ticketsDb];
  },

  // Create Ticket
  createTicket: async (ticket: Omit<Ticket, 'id' | 'createdAt' | 'history'>): Promise<Ticket> => {
    await new Promise((resolve) => setTimeout(resolve, 850));
    const newId = `INC-${Math.floor(1000 + Math.random() * 9000)}`;
    const newTicket: Ticket = {
      ...ticket,
      id: newId,
      createdAt: new Date().toISOString(),
      history: [
        {
          id: '1',
          timestamp: new Date().toISOString(),
          author: 'AI Copilot',
          action: 'Created incident ticket manually via AI Chat recommendation.'
        }
      ]
    };
    ticketsDb.unshift(newTicket);
    setStoredData('copilot_tickets', ticketsDb);
    return newTicket;
  },

  // Update Ticket Status/Assignee
  updateTicket: async (id: string, updates: Partial<Ticket>, author: string = 'User'): Promise<Ticket> => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const index = ticketsDb.findIndex((t) => t.id === id);
    if (index === -1) throw new Error('Ticket not found');

    const oldTicket = ticketsDb[index];
    const newHistoryEvent: TicketEvent = {
      id: `${oldTicket.history.length + 1}`,
      timestamp: new Date().toISOString(),
      author,
      action: `Updated ticket properties: ${Object.keys(updates).join(', ')}`,
      note: updates.status ? `Status changed from ${oldTicket.status} to ${updates.status}` : undefined
    };

    const updatedTicket: Ticket = {
      ...oldTicket,
      ...updates,
      history: [...oldTicket.history, newHistoryEvent]
    };

    ticketsDb[index] = updatedTicket;
    setStoredData('copilot_tickets', ticketsDb);
    return updatedTicket;
  },

  // Add Comment/Activity to Ticket
  addTicketComment: async (id: string, comment: string, author: string): Promise<Ticket> => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const index = ticketsDb.findIndex((t) => t.id === id);
    if (index === -1) throw new Error('Ticket not found');

    const oldTicket = ticketsDb[index];
    const newHistoryEvent: TicketEvent = {
      id: `${oldTicket.history.length + 1}`,
      timestamp: new Date().toISOString(),
      author,
      action: 'Added comment note.',
      note: comment
    };

    const updatedTicket: Ticket = {
      ...oldTicket,
      history: [...oldTicket.history, newHistoryEvent]
    };

    ticketsDb[index] = updatedTicket;
    setStoredData('copilot_tickets', ticketsDb);
    return updatedTicket;
  },

  // Knowledge Base Articles
  getKBArticles: async (): Promise<KBArticle[]> => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return [...kbDb];
  },

  // Vote KB Article Helpful
  voteKBArticle: async (id: string): Promise<KBArticle> => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const index = kbDb.findIndex((article) => article.id === id);
    if (index === -1) throw new Error('Article not found');

    kbDb[index] = {
      ...kbDb[index],
      helpfulCount: kbDb[index].helpfulCount + 1
    };
    setStoredData('copilot_kb', kbDb);
    return kbDb[index];
  },

  // Create Article
  createKBArticle: async (article: Omit<KBArticle, 'id' | 'createdAt' | 'helpfulCount'>): Promise<KBArticle> => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    const newId = `KB-${Math.floor(1000 + Math.random() * 9000)}`;
    const newArticle: KBArticle = {
      ...article,
      id: newId,
      createdAt: new Date().toISOString(),
      helpfulCount: 0
    };
    kbDb.unshift(newArticle);
    setStoredData('copilot_kb', kbDb);
    return newArticle;
  },

  // Fetch Configurations
  getSettings: async (): Promise<SettingsConfig> => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return { ...settingsDb };
  },

  // Update Configurations
  updateSettings: async (settings: SettingsConfig): Promise<SettingsConfig> => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    settingsDb = { ...settings };
    setStoredData('copilot_settings', settingsDb);
    return { ...settingsDb };
  },

  // Get Custom Categories
  getCategories: async (): Promise<string[]> => {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return [...categoriesDb];
  },

  // Update Custom Categories
  updateCategories: async (categories: string[]): Promise<string[]> => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    categoriesDb = [...categories];
    setStoredData('copilot_categories', categoriesDb);
    return [...categoriesDb];
  },

  // Get Urgency Levels
  getUrgencyLevels: async (): Promise<UrgencyLevel[]> => {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return [...urgenciesDb];
  },

  // Update Urgency Levels
  updateUrgencyLevels: async (urgencies: UrgencyLevel[]): Promise<UrgencyLevel[]> => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    urgenciesDb = [...urgencies];
    setStoredData('copilot_urgencies', urgenciesDb);
    return [...urgenciesDb];
  },

  // Get Custom Routing Rules
  getRoutingRules: async (): Promise<RoutingRule[]> => {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return [...rulesDb];
  },

  // Update Custom Routing Rules
  updateRoutingRules: async (rules: RoutingRule[]): Promise<RoutingRule[]> => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    rulesDb = [...rules];
    setStoredData('copilot_rules', rulesDb);
    return [...rulesDb];
  },

  // Batch Incident Triage (Gemini Live API + Local Smart Fallback)
  triageBatch: async (
    descriptions: string[],
    apiKey: string | undefined,
    onProgress: (steps: ChatStep[]) => void
  ): Promise<TriagedTicket[]> => {
    const steps: ChatStep[] = [
      { label: 'Parsing incident text batch...', status: 'running' },
      { label: 'Loading non-engineer rule definitions...', status: 'pending' },
      { label: 'Running keyword classification heuristics...', status: 'pending' },
      { label: 'Synthesizing reasoning & first response cards...', status: 'pending' }
    ];
    onProgress([...steps]);
    await new Promise((resolve) => setTimeout(resolve, 800));

    steps[0].status = 'done';
    steps[1].status = 'running';
    onProgress([...steps]);
    await new Promise((resolve) => setTimeout(resolve, 800));

    steps[1].status = 'done';
    steps[2].status = 'running';
    onProgress([...steps]);

    const activeApiKey = apiKey || settingsDb.geminiApiKey;

    if (activeApiKey && activeApiKey.trim() !== '') {
      try {
        steps[2].label = 'Calling Gemini 1.5 Flash API for triage...';
        onProgress([...steps]);

        const systemPrompt = `You are an automated Support and Security Incident Triage Copilot.
Your job is to analyze incoming ticket descriptions, classify them by category and urgency, suggest a routing destination, draft a professional first response, and flag whether they are security-sensitive.

Use these configuration rules defined by non-engineers:
1. Categories available:
${categoriesDb.map(c => `- ${c}`).join('\n')}

2. Urgency levels & descriptions:
${urgenciesDb.map(u => `- ${u.level}: ${u.description}`).join('\n')}

3. Specific keyword routing rules:
${rulesDb.map(r => `- Keyword(s) "${r.keyword}" -> Category: "${r.category}", Urgency: "${r.urgency}", Route to: "${r.routeTo}", Flag Security-Sensitive: ${r.flagSecurity}`).join('\n')}

INSTRUCTIONS:
- First, check if the ticket text matches any of the specific keyword routing rules. If there's a match, use the category, urgency, routeTo, and flagSecurity from that rule.
- If no keyword rules match, choose the most appropriate category from the list.
- Determine Urgency level based on the descriptions provided.
- Crucially, set "isSecuritySensitive" to true if the ticket text looks security-sensitive (involving credential leaks, exposed access keys/secrets, unauthorized system logins, brute-force activity, exposed backup files, or customer PII leaks), even if no specific keyword rule triggered it.
- Write a short "reasoning" (1-2 sentences) explaining the choices.
- Draft a professional "suggestedFirstResponse". For security-sensitive tickets, it should include instructions to rotate credentials, block IPs, or isolate the resource, and advise the user that the Security Team is investigating.
- Choose a logical "routingDestination" team (like "Database SREs", "Security Response Team", "Billing Ops", "Frontend Team", etc.).
- Give a "confidence" score between 0 and 100 representing how confident you are in this classification.

You must return a JSON object with a single root key "triagedTickets" containing a JSON array of objects.
Each object in the array must match this schema:
{
  "description": string,
  "classification": string,
  "urgency": "critical" | "high" | "medium" | "low",
  "reasoning": string,
  "suggestedFirstResponse": string,
  "routingDestination": string,
  "isSecuritySensitive": boolean,
  "confidence": number
}

Ensure the output conforms exactly to this JSON schema. Do not return any Markdown wrapping (like \`\`\`json) or extra text outside the JSON.`;

        const userPrompt = `Triage the following ${descriptions.length} incident tickets:
${descriptions.map((desc, idx) => `Ticket #${idx + 1}:\n${desc}\n---\n`).join('\n')}`;

        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${activeApiKey}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            contents: [{
              parts: [{ text: systemPrompt + '\n\n' + userPrompt }]
            }],
            generationConfig: {
              responseMimeType: 'application/json'
            }
          })
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status} ${response.statusText}`);
        }

        const resData = await response.json();
        const responseText = resData.candidates?.[0]?.content?.parts?.[0]?.text;
        
        if (!responseText) {
          throw new Error('Empty response from Gemini API');
        }

        const parsed = JSON.parse(responseText);
        const results: TriagedTicket[] = parsed.triagedTickets || parsed;
        
        steps[2].status = 'done';
        steps[3].status = 'running';
        onProgress([...steps]);
        await new Promise((resolve) => setTimeout(resolve, 600));
        steps[3].status = 'done';
        onProgress([...steps]);

        return results;

      } catch (err) {
        console.error('Gemini API call failed, falling back to local analyzer:', err);
        // Fall through to local fallback
      }
    }

    // Local smart fallback analyzer
    steps[2].label = 'Running smart local rules analyzer (Fallback)...';
    onProgress([...steps]);
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const results: TriagedTicket[] = descriptions.map((desc) => {
      const descLower = desc.toLowerCase();
      
      // 1. Check keyword rules
      let matchedRule: RoutingRule | null = null;
      for (const rule of rulesDb) {
        const keywords = rule.keyword.split(',').map(k => k.trim().toLowerCase());
        const hasMatch = keywords.some(kw => kw && descLower.includes(kw));
        if (hasMatch) {
          matchedRule = rule;
          break;
        }
      }

      // 2. Default checks if no rule matched
      let classification = 'Integrations';
      let urgency: 'critical' | 'high' | 'medium' | 'low' = 'medium';
      let routingDestination = 'General Engineering';
      let isSecuritySensitive = false;
      let reason = 'General triage based on default classification thresholds.';
      let firstResponse = 'Thank you for reporting this issue. We have routed it to General Engineering for triage.';

      // Check security signals manually
      const securityKeywords = ['credential', 'password', 'token', 'private key', 'access key', 'secret', 'mfa', 'unauthorized', 'login', 'leak', 'exposure', 'pii'];
      const looksSecurity = securityKeywords.some(kw => descLower.includes(kw));

      if (matchedRule) {
        classification = matchedRule.category;
        urgency = matchedRule.urgency;
        routingDestination = matchedRule.routeTo;
        isSecuritySensitive = matchedRule.flagSecurity;
        reason = `[Rule Match: "${matchedRule.keyword}"] Classified based on configured keyword patterns. Routed to ${matchedRule.routeTo}.`;
      } else {
        // Basic heuristic defaults
        if (descLower.includes('db') || descLower.includes('postgres') || descLower.includes('query')) {
          classification = 'Database';
          urgency = 'high';
          routingDestination = 'Database SREs';
          reason = 'Auto-classified to Caching/Database due to database keywords present in incident description.';
        } else if (descLower.includes('billing') || descLower.includes('payment') || descLower.includes('stripe')) {
          classification = 'Billing';
          urgency = 'medium';
          routingDestination = 'Finance Team';
          reason = 'Auto-classified to Billing due to payment keywords present in incident description.';
        } else if (descLower.includes('css') || descLower.includes('misalign') || descLower.includes('ui') || descLower.includes('padding') || descLower.includes('browser')) {
          classification = 'Frontend / UI';
          urgency = 'low';
          routingDestination = 'Frontend Team';
          reason = 'Auto-classified to Frontend due to UI keywords present in incident description.';
        }

        if (looksSecurity) {
          isSecuritySensitive = true;
          urgency = 'critical';
          routingDestination = 'Security Incident Response Team';
          reason = 'Potential security threat detected (credential leak, unauthorized access, or exposure). Escalated to Security SREs.';
        }
      }

      // Build suggested response
      if (isSecuritySensitive) {
        firstResponse = `WARNING: A potential security incident has been flagged. Credentials exposure, unauthorized access, or key leaks were detected. We have routed this incident to the Security Response Team for immediate lockdown and audit. Please rotate any affected keys immediately.`;
      } else {
        firstResponse = `We have received your report regarding "${classification}". This incident has been set to ${urgency} urgency and routed to the ${routingDestination} team. An engineer is reviewing the diagnostics.`;
      }

      return {
        description: desc,
        classification,
        urgency,
        reasoning: reason,
        suggestedFirstResponse: firstResponse,
        routingDestination,
        isSecuritySensitive,
        confidence: matchedRule ? 95 : 80
      };
    });

    steps[2].status = 'done';
    steps[3].status = 'running';
    onProgress([...steps]);
    await new Promise((resolve) => setTimeout(resolve, 800));
    steps[3].status = 'done';
    onProgress([...steps]);

    return results;
  },

  // AI Analytics Aggregation
  getAnalytics: async () => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    // Computes aggregations on-the-fly from actual stored tickets for real-time fidelity
    const total = ticketsDb.length;
    const bySeverity = { critical: 0, high: 0, medium: 0, low: 0 };
    const byStatus = { open: 0, investigating: 0, mitigated: 0, resolved: 0 };

    ticketsDb.forEach((ticket) => {
      if (bySeverity[ticket.severity] !== undefined) bySeverity[ticket.severity]++;
      if (byStatus[ticket.status] !== undefined) byStatus[ticket.status]++;
    });

    return {
      totalTickets: total,
      bySeverity,
      byStatus,
      resolutionStats: {
        mttrHours: 2.4, // Mean Time to Resolution
        aiTriagePercentage: 88,
        totalAnalyzed: 147
      },
      volumeOverTime: [
        { label: 'Mon', count: 12 },
        { label: 'Tue', count: 19 },
        { label: 'Wed', count: 15 },
        { label: 'Thu', count: 8 },
        { label: 'Fri', count: 24 },
        { label: 'Sat', count: 5 },
        { label: 'Sun', count: 3 }
      ],
      triageAccuracy: [
        { label: 'Auth-Service', value: 92 },
        { label: 'Database', value: 95 },
        { label: 'Payment Gateway', value: 87 },
        { label: 'CDN-Assets', value: 100 },
        { label: 'APIs', value: 89 }
      ]
    };
  },

  // Streaming AI Chat response Simulation
  sendChatQuery: async (
    query: string,
    onProgress: (steps: ChatStep[]) => void,
    onWord: (partialText: string) => void
  ): Promise<ChatMessage> => {
    // 1. Define standard analysis steps
    const steps: ChatStep[] = [
      { label: 'Ingesting logs and context variables...', status: 'running' },
      { label: 'Scanning trace stack lines for known error codes...', status: 'pending' },
      { label: 'Correlating with system topology graphs...', status: 'pending' },
      { label: 'Synthesizing incident root cause card...', status: 'pending' }
    ];

    onProgress([...steps]);

    // Step 1 runs for 1.2s
    await new Promise((resolve) => setTimeout(resolve, 1200));
    steps[0].status = 'done';
    steps[1].status = 'running';
    onProgress([...steps]);

    // Step 2 runs for 1.2s
    await new Promise((resolve) => setTimeout(resolve, 1200));
    steps[1].status = 'done';
    steps[2].status = 'running';
    onProgress([...steps]);

    // Step 3 runs for 1s
    await new Promise((resolve) => setTimeout(resolve, 1000));
    steps[2].status = 'done';
    steps[3].status = 'running';
    onProgress([...steps]);

    // Step 4 runs for 800ms
    await new Promise((resolve) => setTimeout(resolve, 800));
    steps[3].status = 'done';
    onProgress([...steps]);

    // Generate AI Card Content based on Query triggers
    const queryLower = query.toLowerCase();
    let classification = 'API / Gateway Failure';
    let summary = 'General API layer connection abort error triggered under peak query rate.';
    let rootCause = 'Connection limits saturated. Socket descriptors leaked due to improper exception handling.';
    let resolution = 'Deploy hotfix updating TCP socket reuse. Temporarily expand maximum file descriptors limit.';
    let confidence = 89;
    let sources = ['KB-1001', 'Auth Service Deployment logs'];

    if (queryLower.includes('db') || queryLower.includes('postgres') || queryLower.includes('sql') || queryLower.includes('connection')) {
      classification = 'Database Connection Saturation';
      summary = 'Primary PostgreSQL instance ran out of available socket slots (max_connections=100 reached).';
      rootCause = 'Connection pool leak identified in auth-service container replica. Sessions left in "idle" status indefinitely.';
      resolution = 'Kill idle sessions via pg_terminate_backend query. Upgrade Knex/Go db-pool driver configurations. Read KB-1001.';
      confidence = 96;
      sources = ['KB-1001 (Resolving Postgres connection leaks)', 'Kubernetes Pod Events'];
    } else if (queryLower.includes('stripe') || queryLower.includes('payment') || queryLower.includes('webhook')) {
      classification = 'Integrations Webhook Rejection';
      summary = 'External payment providers webhooks rejected with 401 Unauthorized exceptions.';
      rootCause = 'Mismatch in signing key config. Stripe client library failed validation on HTTP POST headers.';
      resolution = 'Verify stripe webhook environment variables. Sync secret with values in Stripe sandbox panel. Read KB-1002.';
      confidence = 93;
      sources = ['KB-1002 (Stripe Webhook Signature Verification)', 'Stripe API Logs'];
    } else if (queryLower.includes('redis') || queryLower.includes('cache') || queryLower.includes('latency')) {
      classification = 'Caching Tier CPU Saturation';
      summary = 'Auth token verification cache latency surged beyond 3s due to Redis thread blocking.';
      rootCause = 'System triggered keys search operations under heavy queue load, blocking Redis event loop.';
      resolution = 'Restrict SCAN / KEYS CLI routines in runtime queries. Allocate additional replica node for authentication requests. Read KB-1003.';
      confidence = 91;
      sources = ['KB-1003 (Redis Cluster CPU Spike Mitigation)', 'Datadog CPU charts'];
    }

    const responseText = `Here is my detailed analysis of the incident details. The issue has been classified as a **${classification}** with a confidence score of **${confidence}%**. 

I have automatically prepared an Incident Triage Response Card below detailing the root cause summary, remediation procedures, and reference knowledge articles. You can copy this assessment or immediately promote this triage to an incident tracking ticket using the action buttons below.`;

    // Stream words
    const words = responseText.split(' ');
    let currentText = '';
    for (let i = 0; i < words.length; i++) {
      currentText += (i === 0 ? '' : ' ') + words[i];
      onWord(currentText);
      await new Promise((resolve) => setTimeout(resolve, 30)); // 30ms per word stream
    }

    // Assemble final ChatMessage
    const assistantMessage: ChatMessage = {
      id: `MSG-${Math.floor(1000 + Math.random() * 9000)}`,
      sender: 'assistant',
      message: responseText,
      timestamp: new Date().toISOString(),
      steps,
      responseCard: {
        classification,
        summary,
        rootCause,
        resolution,
        confidence,
        sources
      }
    };

    return assistantMessage;
  }
};
