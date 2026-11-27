import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_POLICY_PATH = path.resolve(__dirname, '../../policies/return_policy.md');

const CATEGORY_RETURN_WINDOWS = {
  electronics: 7,
  apparel: 14,
  home: 10,
  groceries: 0,
};

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

/**
 * Parses a Markdown policy file into section chunks keyed by `## Heading`.
 */
function parseSections(markdown) {
  const lines = markdown.split(/\r?\n/);
  const sections = [];
  let current = null;

  for (const line of lines) {
    if (line.startsWith('## ')) {
      if (current) sections.push(current);
      current = { title: line.slice(3).trim(), bodyLines: [] };
    } else if (current) {
      current.bodyLines.push(line);
    }
  }
  if (current) sections.push(current);

  return sections.map((sec) => {
    const content = sec.bodyLines.join('\n').trim();
    const tokens = tokenize(`${sec.title} ${content}`);
    return { title: sec.title, content, tokens };
  });
}

/**
 * Computes BM25 relevance score for a query against parsed policy sections.
 */
function scoreBm25(queryTokens, docs, k1 = 1.5, b = 0.75) {
  if (docs.length === 0 || queryTokens.length === 0) return [];
  const avgLen = docs.reduce((sum, d) => sum + d.tokens.length, 0) / docs.length || 1;
  const df = new Map();

  for (const doc of docs) {
    const unique = new Set(doc.tokens);
    for (const term of unique) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }

  return docs.map((doc) => {
    const tfMap = new Map();
    for (const t of doc.tokens) {
      tfMap.set(t, (tfMap.get(t) || 0) + 1);
    }

    let score = 0;
    for (const term of queryTokens) {
      const n = df.get(term) || 0;
      if (n === 0) continue;
      const idf = Math.log((docs.length - n + 0.5) / (n + 0.5) + 1);
      const tf = tfMap.get(term) || 0;
      const titleBoost = doc.title.toLowerCase().includes(term) ? 1.5 : 1.0;
      const num = tf * (k1 + 1);
      const den = tf + k1 * (1 - b + b * (doc.tokens.length / avgLen));
      score += idf * (num / den) * titleBoost;
    }

    return { title: doc.title, content: doc.content, score: Number(score.toFixed(4)) };
  });
}

let cachedSections = null;

function getSections(policyPath = DEFAULT_POLICY_PATH) {
  if (!cachedSections || policyPath !== DEFAULT_POLICY_PATH) {
    const raw = fs.readFileSync(policyPath, 'utf-8');
    const parsed = parseSections(raw);
    if (policyPath === DEFAULT_POLICY_PATH) cachedSections = parsed;
    return parsed;
  }
  return cachedSections;
}

/**
 * Returns the return window in days for a given product category.
 * Defaults to 7 days if an unknown category is encountered.
 */
export function getCategoryReturnWindowDays(category) {
  const key = String(category || '').trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(CATEGORY_RETURN_WINDOWS, key)) {
    return CATEGORY_RETURN_WINDOWS[key];
  }
  return 7;
}

/**
 * Retrieves top matching return policy sections using BM25 keyword retrieval.
 */
export function searchReturnPolicy(queryOrCategory, topK = 2, policyPath = DEFAULT_POLICY_PATH) {
  const sections = getSections(policyPath);
  const queryTokens = tokenize(queryOrCategory);
  const ranked = scoreBm25(queryTokens, sections)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .filter((s) => s.score > 0);

  const general = sections.find((s) => s.title.toLowerCase().includes('general'));
  const results = ranked.length > 0 ? ranked : general ? [{ title: general.title, content: general.content, score: 0 }] : [];

  return {
    query: queryOrCategory,
    matchedSections: results,
    autoRefundLimitInr: 5000,
    returnWindowDays: getCategoryReturnWindowDays(queryOrCategory),
  };
}
