import crypto from "crypto";
import type { DiscoveryCategory } from "@/types/evidence";
import type { ApiKeyStatus, CategoryDiagnostic, ResearchSession } from "@/types/research";

const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours volatile memory lifetime
const MAX_SESSIONS = 100;

declare global {
  var __footprintSessionStore: Map<string, ResearchSession> | undefined;
}

function getStore(): Map<string, ResearchSession> {
  if (!globalThis.__footprintSessionStore) {
    globalThis.__footprintSessionStore = new Map<string, ResearchSession>();
  }
  return globalThis.__footprintSessionStore;
}

function pruneExpiredSessions(store: Map<string, ResearchSession>) {
  const now = Date.now();
  for (const [id, session] of store.entries()) {
    if (now - new Date(session.updatedAt).getTime() > SESSION_TTL_MS) {
      store.delete(id);
    }
  }
  while (store.size > MAX_SESSIONS) {
    const oldestKey = store.keys().next().value;
    if (oldestKey) store.delete(oldestKey);
    else break;
  }
}

export function getApiKeyStatus(): ApiKeyStatus {
  const braveConfigured = Boolean(process.env.BRAVE_SEARCH_API_KEY?.trim());
  const firecrawlConfigured = Boolean(process.env.FIRECRAWL_API_KEY?.trim());
  const openaiConfigured = Boolean(process.env.OPENAI_API_KEY?.trim());
  const groqConfigured = Boolean(process.env.GROQ_API_KEY?.trim());

  const llmProvider: ApiKeyStatus["llmProvider"] = groqConfigured
    ? "groq"
    : openaiConfigured
    ? "openai"
    : "none";

  const searchProvider: ApiKeyStatus["searchProvider"] = braveConfigured
    ? "brave"
    : "open_discovery";

  const missingRequired: string[] = [];
  if (!groqConfigured && !openaiConfigured) {
    missingRequired.push("GROQ_API_KEY (or OPENAI_API_KEY)");
  }

  return {
    braveConfigured,
    firecrawlConfigured,
    openaiConfigured,
    groqConfigured,
    searchProvider,
    llmProvider,
    missingRequired,
    canRunLive: groqConfigured || openaiConfigured,
  };
}

export const CATEGORY_LABELS: Record<DiscoveryCategory, string> = {
  professional_presence: "Professional Presence",
  developer_presence: "Developer Presence",
  publications: "Publications & Research",
  certifications: "Certifications & Credentials",
  public_mentions: "Public Mentions & Events",
  personal_websites: "Personal Websites & Blogs",
};

export function createEmptyDiagnostics(): Record<DiscoveryCategory, CategoryDiagnostic> {
  return {
    professional_presence: {
      category: "professional_presence",
      label: CATEGORY_LABELS.professional_presence,
      queriesExecuted: [],
      rawCount: 0,
      deduplicatedCount: 0,
      verifiedCount: 0,
      likelyCount: 0,
      unverifiedCount: 0,
      status: "empty",
    },
    developer_presence: {
      category: "developer_presence",
      label: CATEGORY_LABELS.developer_presence,
      queriesExecuted: [],
      rawCount: 0,
      deduplicatedCount: 0,
      verifiedCount: 0,
      likelyCount: 0,
      unverifiedCount: 0,
      status: "empty",
    },
    publications: {
      category: "publications",
      label: CATEGORY_LABELS.publications,
      queriesExecuted: [],
      rawCount: 0,
      deduplicatedCount: 0,
      verifiedCount: 0,
      likelyCount: 0,
      unverifiedCount: 0,
      status: "empty",
    },
    certifications: {
      category: "certifications",
      label: CATEGORY_LABELS.certifications,
      queriesExecuted: [],
      rawCount: 0,
      deduplicatedCount: 0,
      verifiedCount: 0,
      likelyCount: 0,
      unverifiedCount: 0,
      status: "empty",
    },
    public_mentions: {
      category: "public_mentions",
      label: CATEGORY_LABELS.public_mentions,
      queriesExecuted: [],
      rawCount: 0,
      deduplicatedCount: 0,
      verifiedCount: 0,
      likelyCount: 0,
      unverifiedCount: 0,
      status: "empty",
    },
    personal_websites: {
      category: "personal_websites",
      label: CATEGORY_LABELS.personal_websites,
      queriesExecuted: [],
      rawCount: 0,
      deduplicatedCount: 0,
      verifiedCount: 0,
      likelyCount: 0,
      unverifiedCount: 0,
      status: "empty",
    },
  };
}

export function createSession(params: {
  linkedinUrl: string;
  mode: "live" | "demo";
  status: ResearchSession["status"];
}): ResearchSession {
  const store = getStore();
  pruneExpiredSessions(store);

  const id = `fp_${crypto.randomBytes(6).toString("hex")}`;
  const now = new Date().toISOString();

  const session: ResearchSession = {
    id,
    createdAt: now,
    updatedAt: now,
    mode: params.mode,
    linkedinUrl: params.linkedinUrl,
    status: params.status,
    apiKeyStatus: getApiKeyStatus(),
    rawResults: [],
    evidence: [],
    categoryDiagnostics: createEmptyDiagnostics(),
    warnings: [],
  };

  store.set(id, session);
  return session;
}

export function getSession(id: string): ResearchSession | undefined {
  const store = getStore();
  pruneExpiredSessions(store);
  return store.get(id);
}

export function updateSession(
  id: string,
  updater: (session: ResearchSession) => ResearchSession
): ResearchSession | undefined {
  const store = getStore();
  const current = store.get(id);
  if (!current) return undefined;
  const updated = updater({
    ...current,
    updatedAt: new Date().toISOString(),
  });
  store.set(id, updated);
  return updated;
}

export function deleteSession(id: string): boolean {
  const store = getStore();
  return store.delete(id);
}
