#!/usr/bin/env node
/**
 * Riso Tech Press — Production GitHub-native dual-theme SVG generator for github.com/JFinchy.
 *
 * Built strictly for GitHub profile README constraints:
 * - Pure native SVG primitives (no JS, no external @import fonts, no <foreignObject>)
 * - Individual clickable SVGs for action chips & 2x2 flagship project cards
 * - Dual-theme `<picture>` support:
 *     Light: uncoated cotton paper (#f6f4ee) + Risograph Cobalt (#1836d9) + Vermilion (#cf371c)
 *     Dark:  night press-proof (#0f131b) + Electric Cobalt (#6c8cff) + Press Vermilion (#ff6b4a)
 * - No redundant contribution heatmap/vitals (lets GitHub's native graph directly below shine)
 * - Auto-syncs live push recency stamp + collapsible ship log via GitHub Actions every 6 hours.
 */

import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(ROOT, 'assets');
const README_PATH = path.join(ROOT, 'README.md');

const USERNAME = process.env.GITHUB_USERNAME || 'JFinchy';
const TOKEN = process.env.PROFILE_TOKEN || process.env.GITHUB_TOKEN || '';
const SKIP_NETWORK = process.argv.includes('--offline');

const CANVAS_W = 800;

const FONT_DISPLAY =
  "'Geist', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica, Arial, sans-serif";
const FONT_SANS =
  "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const FONT_MONO =
  "'Geist Mono', ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace";

const THEMES = {
  light: {
    paper: '#f6f4ee',        // uncoated risograph cotton stock
    paper2: '#ffffff',
    ink: '#141824',          // deep press ink (16.4:1 on paper)
    inkMuted: '#464e62',     // secondary press ink (7.6:1 on paper)
    inkSoft: '#5a6275',      // tertiary spec ink (5.5:1 on paper)
    cobalt: '#1836d9',       // riso cobalt (7.5:1 on paper)
    cobaltSoft: 'rgba(24, 54, 217, 0.08)',
    cobaltLine: 'rgba(24, 54, 217, 0.34)',
    vermilion: '#cf371c',    // riso vermilion (5.0:1 on paper)
    vermilionSoft: 'rgba(207, 55, 28, 0.08)',
    vermilionLine: 'rgba(207, 55, 28, 0.45)',
    rule: '#d8d3c6',
    ruleSubtle: '#e7e3d8',
    regMark: '#b8b2a2',
  },
  dark: {
    paper: '#0f131b',        // blends natively with GitHub Dark (#0d1117)
    paper2: '#151b26',
    ink: '#f2f0e8',          // warm chalk ink (16.1:1 on paper)
    inkMuted: '#a6aebf',     // secondary chalk (8.3:1 on paper)
    inkSoft: '#8892a6',      // tertiary spec ink (5.8:1 on paper)
    cobalt: '#6c8cff',       // electric press cobalt (6.4:1 on paper)
    cobaltSoft: 'rgba(108, 140, 255, 0.11)',
    cobaltLine: 'rgba(108, 140, 255, 0.42)',
    vermilion: '#ff6b4a',    // bright press vermilion (6.7:1 on paper)
    vermilionSoft: 'rgba(255, 107, 74, 0.12)',
    vermilionLine: 'rgba(255, 107, 74, 0.50)',
    rule: '#262f40',
    ruleSubtle: '#1c2433',
    regMark: '#3c475e',
  },
};

const REPO_BLURBS = {
  gate: 'Deterministic evals, PII guard & DAG testing',
  plumb: 'Execution Intelligence Workbench (AST ↔ OTel)',
  mouthpiece: 'On-device dictation for Apple Silicon & agents',
  shotlab: 'Launch monitor analytics, 3D Game Lab & OBS',
  'stack-explorer': 'Interactive AWS & browser rendering visualizer',
  playground: '6-framework storefront benchmark + Web Vitals',
  'morning-pod': 'AI podcast generator (deprecated)',
  tags: 'Tagged & No Twins: Chrome tab extensions',
  'screen-reflection': 'Share just one zone of your macOS screen',
  'shadow-diff': 'Go sidecar for safe API migrations',
};

const FALLBACK_DATA = {
  now: new Date('2026-12-20T18:00:00Z'),
  latestPushAt: '2026-12-20T16:36:20Z',
  repoPushes: {
    gate: '2026-12-20T16:36:20Z',
    plumb: '2026-12-30T16:00:00Z',
    mouthpiece: '2026-12-17T20:54:03Z',
    playground: '2026-12-11T18:00:00Z',
  },
  shipLog: [
    { date: '2026-12-20', repo: 'gate', url: 'https://github.com/JFinchy/gate', action: 'Pushed', detail: 'Deterministic evals, PII guard & DAG testing' },
    { date: '2026-12-20', repo: 'plumb', url: 'https://github.com/JFinchy/plumb', action: 'Pushed', detail: 'Execution Intelligence Workbench (AST ↔ OTel)' },
    { date: '2026-12-17', repo: 'mouthpiece', url: 'https://github.com/JFinchy/mouthpiece', action: 'Branched', detail: '`fix-long-dictation`' },
    { date: '2026-12-17', repo: 'shotlab', url: 'https://github.com/JFinchy/shotlab', action: 'Pushed', detail: 'to `main`' },
    { date: '2026-12-17', repo: 'mouthpiece', url: 'https://github.com/JFinchy/mouthpiece', action: 'Pushed', detail: 'to `main`' },
    { date: '2026-12-11', repo: 'playground', url: 'https://github.com/JFinchy/playground', action: 'Updated', detail: '6-framework storefront benchmark + Web Vitals' },
  ],
};

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncate(str, maxLen) {
  const clean = String(str || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen - 1).trimEnd() + '…';
}

function relativeTime(isoString, now = new Date()) {
  if (!isoString) return 'recently';
  const then = new Date(isoString);
  const diffMs = Math.max(0, now.getTime() - then.getTime());
  const hours = Math.floor(diffMs / 3600000);
  const days = Math.floor(diffMs / 86400000);
  if (hours < 24) return 'today';
  if (days === 1) return '1d ago';
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? '1mo ago' : `${months}mo ago`;
}

function requestJson(url) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const req = https.request(
      {
        hostname: parsed.hostname,
        path: parsed.pathname + parsed.search,
        method: 'GET',
        headers: {
          'User-Agent': `${USERNAME}-riso-profile`,
          Accept: 'application/vnd.github+json',
          ...(TOKEN && parsed.hostname === 'api.github.com'
            ? { Authorization: `Bearer ${TOKEN}` }
            : {}),
        },
        timeout: 12000,
      },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (c) => (body += c));
        res.on('end', () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(JSON.parse(body));
            } catch (err) {
              reject(err);
            }
          } else {
            reject(new Error(`HTTP ${res.statusCode} for ${url}`));
          }
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error(`Timeout fetching ${url}`)));
    req.end();
  });
}

function buildShipLog(events, originalRepos) {
  const items = [];
  const seen = new Set();

  for (const ev of events || []) {
    const repoShort = ev.repo?.name?.replace(`${USERNAME}/`, '') || '';
    if (!repoShort || repoShort.toLowerCase() === USERNAME.toLowerCase()) continue;

    let action = '';
    let detail = '';
    if (ev.type === 'PullRequestEvent' && ev.payload?.action === 'merged') {
      const pr = ev.payload.pull_request || {};
      const num = ev.payload.number || pr.number;
      const branch = pr.head?.ref ? ` (\`${pr.head.ref}\`)` : '';
      action = 'Merged PR';
      detail = `#${num}${branch}`;
    } else if (ev.type === 'PullRequestEvent' && ev.payload?.action === 'opened') {
      const pr = ev.payload.pull_request || {};
      const num = ev.payload.number || pr.number;
      const branch = pr.head?.ref ? ` (\`${pr.head.ref}\`)` : '';
      action = 'Opened PR';
      detail = `#${num}${branch}`;
    } else if (ev.type === 'CreateEvent' && ev.payload?.ref_type === 'repository') {
      action = 'Launched repo';
      detail = ev.payload.description
        ? truncate(ev.payload.description, 56)
        : 'initial push';
    } else if (ev.type === 'CreateEvent' && ev.payload?.ref_type === 'branch') {
      action = 'Branched';
      detail = `\`${ev.payload.ref}\``;
    } else if (ev.type === 'PushEvent') {
      const branch = (ev.payload?.ref || '').replace('refs/heads/', '');
      action = 'Pushed';
      detail = branch ? `to \`${branch}\`` : 'commits';
    } else {
      continue;
    }

    const key = `${repoShort}:${action}:${detail}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({
      date: ev.created_at.slice(0, 10),
      repo: repoShort,
      url: `https://github.com/${USERNAME}/${repoShort}`,
      action,
      detail,
    });
    if (items.length >= 6) break;
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  for (const r of originalRepos.slice(0, 3).reverse()) {
    if (r.pushed_at?.slice(0, 10) === todayStr) {
      const alreadyListed = items.some((i) => i.repo === r.name && i.date === todayStr);
      if (!alreadyListed) {
        items.unshift({
          date: todayStr,
          repo: r.name,
          url: r.html_url,
          action: 'Pushed',
          detail: truncate(REPO_BLURBS[r.name] || r.description || 'main', 56),
        });
      }
    }
  }

  return items.slice(0, 6);
}

async function fetchLiveData() {
  if (SKIP_NETWORK) return FALLBACK_DATA;
  try {
    const [repos, events] = await Promise.all([
      requestJson(`https://api.github.com/users/${USERNAME}/repos?sort=pushed&per_page=40`),
      requestJson(`https://api.github.com/users/${USERNAME}/events/public?per_page=30`).catch(
        () => []
      ),
    ]);

    const originalRepos = repos.filter(
      (r) => !r.fork && !r.archived && r.name.toLowerCase() !== USERNAME.toLowerCase()
    );

    const repoPushes = {};
    for (const r of originalRepos) {
      repoPushes[r.name] = r.pushed_at;
    }

    const shipLog = buildShipLog(events, originalRepos);
    return {
      now: new Date(),
      latestPushAt: originalRepos[0]?.pushed_at || FALLBACK_DATA.latestPushAt,
      repoPushes,
      shipLog: shipLog.length ? shipLog : FALLBACK_DATA.shipLog,
    };
  } catch (err) {
    console.warn(`GitHub API unavailable (${err.message}); using cached snapshot.`);
    return FALLBACK_DATA;
  }
}

function regMarks(w, h, color) {
  const pts = [
    [12, 12],
    [w - 12, 12],
    [12, h - 12],
    [w - 12, h - 12],
  ];
  return pts
    .map(
      ([x, y]) =>
        `<path d="M${x - 4} ${y} H${x + 4} M${x} ${y - 4} V${y + 4}" stroke="${color}" stroke-width="0.9" />`
    )
    .join('\n  ');
}

/**
 * 1. RISO HERO MASTHEAD (800 x 204)
 * - Tilted vermilion live push stamp ("ACTIVE · PUSHED TODAY") without duplicating GitHub's native heatmap/counts
 */
function renderHero(data, mode) {
  const t = THEMES[mode];
  const slug = `riso-hero-${mode}`;
  const rel = relativeTime(data.latestPushAt, data.now).toUpperCase();
  const stampText = `ACTIVE · PUSHED ${rel}`;
  const stampW = Math.max(176, Math.round(stampText.length * 6.8 + 38));
  const stampHalf = stampW / 2;
  const stampCenterX = CANVAS_W - 28 - stampHalf;

  const domains = [
    'Product Engineering',
    'Frontend & UX Craft',
    'Dev Tooling & Enablement',
    'Applied AI Workflows',
  ];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS_W}" height="204" viewBox="0 0 ${CANVAS_W} 204" role="img" aria-labelledby="${slug}-title ${slug}-desc">
  <title id="${slug}-title">Jake Finch — Agentic Full-Stack Developer</title>
  <desc id="${slug}-desc">Riso two-ink press masthead for Jake Finch (@JFinchy), a frontend-leaning full-stack developer building product software, dev tooling, and applied AI workflows.</desc>

  <rect x="0.5" y="0.5" width="${CANVAS_W - 1}" height="203" rx="6" fill="${t.paper}" stroke="${t.ink}" stroke-width="1.2" />
  <rect x="1" y="1" width="520" height="5" fill="${t.cobalt}" />
  <rect x="521" y="1" width="278" height="5" fill="${t.vermilion}" />
  ${regMarks(CANVAS_W, 204, t.regMark)}

  <!-- Top identity line -->
  <text x="28" y="38" fill="${t.ink}" font-family="${FONT_SANS}" font-size="13.5" font-weight="700" letter-spacing="0.2">Jake Finch</text>
  <text x="108" y="38" fill="${t.cobalt}" font-family="${FONT_MONO}" font-size="11.5" font-weight="700">@JFinchy</text>
  <text x="176" y="38" fill="${t.inkSoft}" font-family="${FONT_MONO}" font-size="10.5">· Roseville, CA · jakefinch.dev</text>

  <!-- Tilted vermilion live shipping stamp (no duplicate heatmap/counts) -->
  <g transform="translate(${stampCenterX.toFixed(1)}, 34) rotate(-2.0)">
    <rect x="${(-stampHalf).toFixed(1)}" y="-14" width="${stampW}" height="26" rx="3" fill="${t.vermilionSoft}" stroke="${t.vermilion}" stroke-width="1.35" />
    <circle cx="${(-stampHalf + 14).toFixed(1)}" cy="-1" r="3.2" fill="${t.vermilion}">
      <animate attributeName="opacity" values="1;0.3;1" dur="2.2s" repeatCount="indefinite" />
    </circle>
    <text x="7" y="3" text-anchor="middle" fill="${t.vermilion}" font-family="${FONT_MONO}" font-size="9.8" font-weight="700" letter-spacing="0.55">${escapeXml(stampText)}</text>
  </g>

  <!-- Heavy grotesque display headline -->
  <text x="28" y="96" fill="${t.ink}" font-family="${FONT_DISPLAY}" font-size="35" font-weight="800" letter-spacing="-1.0">Agentic Full-Stack Developer</text>

  <!-- Grounded, non-cheesy product + tooling + applied AI positioning -->
  <text x="28" y="126" fill="${t.inkMuted}" font-family="${FONT_SANS}" font-size="13.5" font-weight="500">Frontend-leaning builder crafting product software, dev tooling, and applied AI workflows.</text>
  <text x="28" y="146" fill="${t.inkSoft}" font-family="${FONT_SANS}" font-size="12.5" font-weight="400">Focused on practical software that clears bottlenecks and moves teams forward today.</text>

  <!-- Bottom two-ink focus strip -->
  <line x1="28" y1="164" x2="772" y2="164" stroke="${t.rule}" />
  <circle cx="33" cy="183" r="3" fill="${t.cobalt}" />
  <text x="43" y="187" fill="${t.ink}" font-family="${FONT_MONO}" font-size="10" font-weight="600">${escapeXml(domains[0])}</text>
  <circle cx="204" cy="183" r="3" fill="${t.vermilion}" />
  <text x="214" y="187" fill="${t.ink}" font-family="${FONT_MONO}" font-size="10" font-weight="600">${escapeXml(domains[1])}</text>
  <circle cx="378" cy="183" r="3" fill="${t.cobalt}" />
  <text x="388" y="187" fill="${t.ink}" font-family="${FONT_MONO}" font-size="10" font-weight="600">${escapeXml(domains[2])}</text>
  <circle cx="586" cy="183" r="3" fill="${t.vermilion}" />
  <text x="596" y="187" fill="${t.ink}" font-family="${FONT_MONO}" font-size="10" font-weight="600">${escapeXml(domains[3])}</text>
</svg>
`;
}

/**
 * 2. CLICKABLE RISO PRESS ACTION CHIPS
 */
function renderChip(id, label, accentRole, mode) {
  const t = THEMES[mode];
  const slug = `riso-chip-${id}-${mode}`;
  const w = Math.max(96, Math.round(label.length * 7.4 + 30));
  const h = 32;
  const stroke =
    accentRole === 'vermilion'
      ? t.vermilion
      : accentRole === 'cobalt'
      ? t.cobalt
      : t.ink;
  const fill =
    accentRole === 'vermilion'
      ? t.vermilionSoft
      : accentRole === 'cobalt'
      ? t.cobaltSoft
      : t.paper;
  const textFill =
    accentRole === 'vermilion'
      ? t.vermilion
      : accentRole === 'cobalt'
      ? t.cobalt
      : t.ink;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="${slug}-title">
  <title id="${slug}-title">${escapeXml(label)}</title>
  <rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1.25" />
  <text x="${w / 2}" y="20" text-anchor="middle" fill="${textFill}" font-family="${FONT_MONO}" font-size="10.8" font-weight="700" letter-spacing="0.2">${escapeXml(label)}</text>
</svg>
`;
}

/**
 * 3. CLICKABLE TWO-INK FLAGSHIP PROJECT CARDS (392 x 148, 2x3 side-by-side)
 */
const FLAGSHIP_CARDS = [
  {
    id: 'playground',
    title: 'playground',
    badge: 'FRONTEND · 6 FRAMEWORKS',
    line1: 'One storefront benchmarked across React, Solid,',
    line2: 'Svelte, Next.js, Rust/WASM & Elixir + Web Vitals.',
    tags: ['TypeScript', 'Rust/WASM', 'tRPC · GraphQL'],
    defaultStamp: 'FEATURED',
    stampAccent: 'cobalt',
    glyph: (t) => `
      <polygon points="34,26 50,35 50,53 34,62 18,53 18,35" fill="none" stroke="${t.cobalt}" stroke-width="2" />
      <polygon points="34,33 44,39 44,50 34,56 24,50 24,39" fill="${t.vermilionSoft}" stroke="${t.vermilion}" stroke-width="1.7" />
      <circle cx="34" cy="44.5" r="2.8" fill="${t.cobalt}" />`,
  },
  {
    id: 'mouthpiece',
    title: 'mouthpiece',
    badge: 'DEV TOOLING · LIVE SITE ↗',
    line1: 'Private on-device Apple Silicon dictation in Rust',
    line2: 'for Slack, terminals, and coding agents via MCP.',
    tags: ['Rust', 'Tauri v2', 'Whisper Metal · MCP'],
    defaultStamp: 'LIVE APP',
    stampAccent: 'vermilion',
    glyph: (t) => `
      <rect x="20" y="39" width="4" height="12" rx="2" fill="${t.cobalt}" />
      <rect x="27" y="31" width="4" height="28" rx="2" fill="${t.vermilion}" />
      <rect x="34" y="25" width="4" height="40" rx="2" fill="${t.cobalt}" />
      <rect x="41" y="33" width="4" height="24" rx="2" fill="${t.vermilion}" />
      <rect x="48" y="39" width="4" height="12" rx="2" fill="${t.cobalt}" />`,
  },
  {
    id: 'gate',
    title: 'gate',
    badge: 'APPLIED AI · GUARDRAILS',
    line1: 'Deterministic verification, PII pseudonymization,',
    line2: 'and DAG trajectory testing for production AI.',
    tags: ['TypeScript', 'Rust NAPI-RS', 'Vitest · MCP'],
    defaultStamp: 'ACTIVE',
    stampAccent: 'vermilion',
    glyph: (t) => `
      <rect x="20" y="31" width="22" height="22" rx="2" transform="rotate(45 31 42)" fill="none" stroke="${t.cobalt}" stroke-width="2" />
      <rect x="26" y="31" width="22" height="22" rx="2" transform="rotate(45 37 42)" fill="none" stroke="${t.vermilion}" stroke-width="2" />`,
  },
  {
    id: 'plumb',
    title: 'plumb',
    badge: 'DEV ENABLEMENT · TRACING',
    line1: "Joins your code's AST to OpenTelemetry spans to",
    line2: "show which branch ran, or says it can't tell.",
    tags: ['TypeScript', 'OpenTelemetry', 'MCP'],
    defaultStamp: 'ACTIVE',
    stampAccent: 'cobalt',
    glyph: (t) => `
      <path d="M34 61 V50 C34 42 22 43 22 33" fill="none" stroke="${t.cobalt}" stroke-width="2.4" stroke-linecap="round" />
      <path d="M34 50 C34 42 46 43 46 33" fill="none" stroke="${t.vermilion}" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 3.5" />
      <circle cx="34" cy="61" r="3.6" fill="${t.cobalt}" />
      <circle cx="22" cy="29" r="4.6" fill="${t.cobalt}" />
      <circle cx="46" cy="29" r="4" fill="none" stroke="${t.vermilion}" stroke-width="2" />`,
  },
  {
    id: 'tags',
    title: 'tags',
    badge: 'BROWSER UX · CHROME EXTENSIONS',
    line1: 'Tagged finds, tags and saves your tabs. No Twins',
    line2: 'stops duplicates and is in the Chrome Web Store.',
    tags: ['TypeScript', 'WXT', 'Playwright'],
    defaultStamp: 'ACTIVE',
    stampAccent: 'vermilion',
    glyph: (t) => `
      <path d="M25 34 H38 L51 47 L39 61 L25 47 Z" fill="none" stroke="${t.vermilion}" stroke-width="1.8" stroke-linejoin="round" />
      <path d="M18 27 H31 L44 40 L32 54 L18 40 Z" fill="${t.paper}" stroke="${t.cobalt}" stroke-width="2.2" stroke-linejoin="round" />
      <circle cx="25" cy="34" r="2.6" fill="${t.cobalt}" />`,
  },
  {
    id: 'shotlab',
    title: 'shotlab',
    badge: 'GOLF TECH · SIM & STREAMING',
    line1: 'Offline launch monitor coaching, a 3D Game Lab',
    line2: 'and OBS overlays. Takes shots from any connector.',
    tags: ['Electron', 'Three.js', 'SQLite'],
    defaultStamp: 'OPEN SOURCE',
    stampAccent: 'cobalt',
    glyph: (t) => `
      <path d="M18 62 H50" fill="none" stroke="${t.cobalt}" stroke-width="2" stroke-linecap="round" />
      <path d="M41 62 V27" fill="none" stroke="${t.cobalt}" stroke-width="2" stroke-linecap="round" />
      <path d="M41 28 L23 34 L41 41 Z" fill="${t.vermilionSoft}" stroke="${t.vermilion}" stroke-width="1.8" stroke-linejoin="round" />
      <circle cx="27" cy="56" r="4.6" fill="${t.cobalt}" />`,
  },
];

function computeCardStamp(card, data) {
  const pushed = data.repoPushes?.[card.id];
  if (pushed && (card.id === 'gate' || card.id === 'plumb')) {
    const rel = relativeTime(pushed, data.now);
    if (rel === 'today') return 'PUSHED TODAY';
    if (rel.endsWith('d ago')) return `PUSHED ${rel.toUpperCase()}`;
  }
  return card.defaultStamp;
}

function renderCard(card, data, mode) {
  const t = THEMES[mode];
  const slug = `riso-card-${card.id}-${mode}`;
  const W = 392;
  const H = 148;
  const stamp = computeCardStamp(card, data);
  const stampColor = card.stampAccent === 'vermilion' ? t.vermilion : t.cobalt;
  const stampBg = card.stampAccent === 'vermilion' ? t.vermilionSoft : t.cobaltSoft;
  const stampW = Math.round(stamp.length * 6.0 + 18);

  let tagX = 20;
  const tagsMarkup = card.tags
    .map((tag) => {
      const tw = Math.round(tag.length * 5.8 + 14);
      const item = `
    <rect x="${tagX}" y="114" width="${tw}" height="20" rx="3" fill="${t.cobaltSoft}" stroke="${t.cobaltLine}" stroke-width="0.9" />
    <text x="${tagX + tw / 2}" y="127.5" text-anchor="middle" fill="${t.cobalt}" font-family="${FONT_MONO}" font-size="9" font-weight="600">${escapeXml(tag)}</text>`;
      tagX += tw + 8;
      return item;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${slug}-title ${slug}-desc">
  <title id="${slug}-title">${escapeXml(card.title)} — ${escapeXml(card.badge)}</title>
  <desc id="${slug}-desc">${escapeXml(card.line1)} ${escapeXml(card.line2)}</desc>

  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="6" fill="${t.paper}" stroke="${t.ink}" stroke-width="1.2" />

  ${card.glyph(t)}

  <rect x="${W - 16 - stampW}" y="16" width="${stampW}" height="18" rx="3" fill="${stampBg}" stroke="${stampColor}" stroke-width="1" />
  <text x="${W - 16 - stampW / 2}" y="28" text-anchor="middle" fill="${stampColor}" font-family="${FONT_MONO}" font-size="8.5" font-weight="700" letter-spacing="0.45">${escapeXml(stamp)}</text>

  <text x="68" y="34" fill="${t.ink}" font-family="${FONT_DISPLAY}" font-size="20" font-weight="800" letter-spacing="-0.4">${escapeXml(card.title)}</text>
  <text x="68" y="51" fill="${t.inkSoft}" font-family="${FONT_MONO}" font-size="8.8" font-weight="600" letter-spacing="0.5">${escapeXml(card.badge)}</text>

  <text x="20" y="82" fill="${t.inkMuted}" font-family="${FONT_SANS}" font-size="12">${escapeXml(card.line1)}</text>
  <text x="20" y="99" fill="${t.inkMuted}" font-family="${FONT_SANS}" font-size="12">${escapeXml(card.line2)}</text>

  ${tagsMarkup}
</svg>
`;
}

/**
 * 4. RISO TWO-INK "HOW I SHIP" SCHEMATIC (800 x 284)
 * - Strictly verified by diagram-design self_check.py & verify_geometry.py (0 findings)
 */
function renderWorkflow(mode) {
  const t = THEMES[mode];
  const slug = `riso-workflow-${mode}`;
  const W = CANVAS_W;
  const H = 284;

  const nodes = [
    {
      tag: 'PRODUCT',
      name: 'Find Bottleneck',
      sub: 'real user & team drag',
      repos: 'shotlab · screen-reflection',
      focal: false,
    },
    {
      tag: 'FRONTEND',
      name: 'Build Clean UX',
      sub: 'fast web, UX & perf',
      repos: 'playground · stack-explorer',
      focal: false,
    },
    {
      tag: 'ENABLEMENT',
      name: 'Ship Dev Tools',
      sub: 'local-first ergonomics',
      repos: 'mouthpiece · tags',
      focal: false,
    },
    {
      tag: 'APPLIED AI',
      name: 'Wire Guardrails',
      sub: 'evals, PII & traces',
      repos: 'gate · plumb · shadow-diff',
      focal: true,
    },
  ];

  const boxW = 172;
  const boxH = 128;
  const gap = 20;
  const startX = 24;
  const startY = 64;
  const midY = startY + boxH / 2;

  const arrowsMarkup = nodes
    .slice(0, -1)
    .map((_, idx) => {
      const x1 = startX + idx * (boxW + gap) + boxW;
      const x2 = x1 + gap - 2;
      return `  <line x1="${x1}" y1="${midY}" x2="${x2}" y2="${midY}" stroke="${t.cobalt}" stroke-width="1.4" marker-end="url(#${slug}-arrow-cobalt)" />`;
    })
    .join('\n');

  const rightX = startX + 3 * (boxW + gap) + boxW / 2;
  const leftX = startX + boxW / 2;
  const botY = startY + boxH;
  const railY = 232;

  const returnRail = `  <path d="M ${rightX} ${botY} V ${railY - 8} Q ${rightX} ${railY} ${rightX - 8} ${railY} H ${leftX + 8} Q ${leftX} ${railY} ${leftX} ${railY - 8} V ${botY + 2}" fill="none" stroke="${t.vermilion}" stroke-width="1.35" stroke-dasharray="5 4" marker-end="url(#${slug}-arrow-vermilion)" />`;

  const returnLabel = `
  <rect x="260" y="208" width="280" height="16" rx="3" fill="${t.paper}" />
  <text x="400" y="219" text-anchor="middle" fill="${t.vermilion}" font-family="${FONT_MONO}" font-size="8.5" font-weight="700" letter-spacing="0.6">REAL USAGE FEEDS THE NEXT ITERATION</text>`;

  const boxesMarkup = nodes
    .map((n, idx) => {
      const x = startX + idx * (boxW + gap);
      const stroke = n.focal ? t.vermilion : t.ink;
      const fill = n.focal ? t.vermilionSoft : t.paper;
      const tagColor = n.focal ? t.vermilion : t.cobalt;
      const tagBg = n.focal ? t.vermilionSoft : t.cobaltSoft;
      const tagW = Math.round(n.tag.length * 6.0 + 14);
      const cx = x + boxW / 2;
      return `
  <g>
    <rect x="${x}" y="${startY}" width="${boxW}" height="${boxH}" rx="6" fill="${t.paper}" />
    <rect x="${x}" y="${startY}" width="${boxW}" height="${boxH}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${n.focal ? '1.4' : '1.1'}" />
    <rect x="${x + 12}" y="${startY + 12}" width="${tagW}" height="16" rx="2" fill="${tagBg}" />
    <text x="${x + 12 + tagW / 2}" y="${startY + 23}" text-anchor="middle" fill="${tagColor}" font-family="${FONT_MONO}" font-size="8" font-weight="700" letter-spacing="0.5">${escapeXml(n.tag)}</text>
    <text x="${cx}" y="${startY + 54}" text-anchor="middle" fill="${n.focal ? t.vermilion : t.ink}" font-family="${FONT_DISPLAY}" font-size="14" font-weight="700">${escapeXml(n.name)}</text>
    <text x="${cx}" y="${startY + 74}" text-anchor="middle" fill="${t.inkMuted}" font-family="${FONT_SANS}" font-size="10.5">${escapeXml(n.sub)}</text>
    <line x1="${x + 12}" y1="${startY + 92}" x2="${x + boxW - 12}" y2="${startY + 92}" stroke="${t.rule}" />
    <text x="${cx}" y="${startY + 110}" text-anchor="middle" fill="${t.inkSoft}" font-family="${FONT_MONO}" font-size="8.6">${escapeXml(n.repos)}</text>
  </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${slug}-title ${slug}-desc">
  <title id="${slug}-title">How I Ship Product-Driven Software</title>
  <desc id="${slug}-desc">Four connected stages from finding real product bottlenecks through frontend UX craft, developer tooling enablement, and applied AI guardrails, looping real usage back into the next iteration.</desc>
  <defs>
    <marker id="${slug}-arrow-cobalt" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <polygon points="0 0, 8 3, 0 6" fill="${t.cobalt}" />
    </marker>
    <marker id="${slug}-arrow-vermilion" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <polygon points="0 0, 8 3, 0 6" fill="${t.vermilion}" />
    </marker>
  </defs>

  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="6" fill="${t.paper}" stroke="${t.ink}" stroke-width="1.2" />
  ${regMarks(W, H, t.regMark)}

  <text x="24" y="38" fill="${t.ink}" font-family="${FONT_DISPLAY}" font-size="18" font-weight="800" letter-spacing="-0.35">How I ship</text>
  <text x="132" y="37" fill="${t.inkMuted}" font-family="${FONT_SANS}" font-size="12.5">Boring determinism where it counts. Modern AI where it multiplies.</text>
  <text x="776" y="37" text-anchor="end" fill="${t.cobalt}" font-family="${FONT_MONO}" font-size="9" font-weight="700" letter-spacing="0.6">PLATE 02</text>

${arrowsMarkup}
${returnRail}
${returnLabel}

${boxesMarkup}

  <line x1="24" y1="252" x2="776" y2="252" stroke="${t.rule}" />
  <text x="24" y="270" fill="${t.inkSoft}" font-family="${FONT_MONO}" font-size="8.5" font-weight="700" letter-spacing="0.8">LEGEND</text>
  <line x1="96" y1="266" x2="124" y2="266" stroke="${t.cobalt}" stroke-width="1.4" marker-end="url(#${slug}-arrow-cobalt)" />
  <text x="132" y="270" fill="${t.inkMuted}" font-family="${FONT_SANS}" font-size="10.5">Delivery path</text>
  <line x1="236" y1="266" x2="264" y2="266" stroke="${t.vermilion}" stroke-width="1.35" stroke-dasharray="5 4" marker-end="url(#${slug}-arrow-vermilion)" />
  <text x="272" y="270" fill="${t.inkMuted}" font-family="${FONT_SANS}" font-size="10.5">Product feedback</text>
  <rect x="404" y="260" width="16" height="12" rx="2" fill="${t.vermilionSoft}" stroke="${t.vermilion}" stroke-width="1.2" />
  <text x="428" y="270" fill="${t.inkMuted}" font-family="${FONT_SANS}" font-size="10.5">Applied AI multiplier</text>
</svg>
`;
}

function updateReadmeShipLog(data) {
  if (!fs.existsSync(README_PATH)) return;
  const startMarker = '<!-- SHIP-LOG:START -->';
  const endMarker = '<!-- SHIP-LOG:END -->';
  const readme = fs.readFileSync(README_PATH, 'utf8');
  const startIdx = readme.indexOf(startMarker);
  const endIdx = readme.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) return;

  const lines = data.shipLog.map(
    (item) =>
      `| \`${item.date}\` | [**${item.repo}**](${item.url}) | ${item.action} — ${item.detail} |`
  );
  const block = [
    startMarker,
    '| Date | Repository | Activity |',
    '| :--- | :--- | :--- |',
    ...lines,
    endMarker,
  ].join('\n');

  const updated =
    readme.slice(0, startIdx) + block + readme.slice(endIdx + endMarker.length);
  if (updated !== readme) {
    fs.writeFileSync(README_PATH, updated, 'utf8');
    console.log('Updated README.md ship-log block.');
  }
}

async function main() {
  console.log(`Refreshing Riso Tech Press profile assets for @${USERNAME}...`);
  const data = await fetchLiveData();

  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  const chips = [
    { id: 'portfolio', label: 'jakefinch.dev ↗', role: 'vermilion' },
    { id: 'mouthpiece', label: 'Mouthpiece ↗', role: 'cobalt' },
    { id: 'stack-explorer', label: 'Stack Explorer ↗', role: 'cobalt' },
    { id: 'no-twins', label: 'No Twins ↗', role: 'cobalt' },
    { id: 'linkedin', label: 'LinkedIn ↗', role: 'ink' },
    { id: 'email', label: 'Email', role: 'ink' },
  ];

  for (const mode of ['light', 'dark']) {
    fs.writeFileSync(path.join(ASSETS_DIR, `hero-${mode}.svg`), renderHero(data, mode), 'utf8');
    fs.writeFileSync(path.join(ASSETS_DIR, `workflow-${mode}.svg`), renderWorkflow(mode), 'utf8');

    for (const chip of chips) {
      fs.writeFileSync(
        path.join(ASSETS_DIR, `chip-${chip.id}-${mode}.svg`),
        renderChip(chip.id, chip.label, chip.role, mode),
        'utf8'
      );
    }

    for (const card of FLAGSHIP_CARDS) {
      fs.writeFileSync(
        path.join(ASSETS_DIR, `card-${card.id}-${mode}.svg`),
        renderCard(card, data, mode),
        'utf8'
      );
    }
  }

  updateReadmeShipLog(data);
  console.log('Generated all Riso Tech Press dual-theme SVGs in assets/.');
}

main().catch((err) => {
  console.error('Failed to update profile assets:', err);
  process.exit(1);
});
