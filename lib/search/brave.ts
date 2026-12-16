import crypto from "crypto";
import type { DiscoveryCategory, RawSearchResult } from "@/types/evidence";
import type { IdentityContext } from "@/types/profile";
import type { CategoryDiagnostic } from "@/types/research";
import { CATEGORY_LABELS } from "@/lib/utils/session-store";

interface BraveWebResultItem {
  title?: string;
  url?: string;
  description?: string;
  age?: string;
  page_age?: string;
  meta_url?: {
    hostname?: string;
  };
}

interface BraveSearchApiResponse {
  web?: {
    results?: BraveWebResultItem[];
  };
}

export function canonicalizeUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.hash = "";
    const trackingParams = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "trk",
      "ref",
      "fbclid",
      "gclid",
    ];
    for (const key of trackingParams) {
      parsed.searchParams.delete(key);
    }
    parsed.hostname = parsed.hostname.replace(/^www\./i, "").toLowerCase();
    const path = parsed.pathname.replace(/\/+$/, "") || "/";
    return `${parsed.protocol}//${parsed.hostname}${path}${parsed.search}`;
  } catch {
    return rawUrl.trim();
  }
}

function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return "unknown";
  }
}

export function buildCategoryQueries(
  context: IdentityContext
): Record<DiscoveryCategory, string[]> {
  const name = `"${context.fullName}"`;
  const employer = context.currentEmployer ? `"${context.currentEmployer}"` : "";
  const prevEmployer = context.previousEmployers[0]
    ? `"${context.previousEmployers[0]}"`
    : "";
  const edu = context.education[0] ? `"${context.education[0]}"` : "";
  const role = context.primaryRole ? `"${context.primaryRole}"` : "";
  const project = context.knownProjects[0] ? `"${context.knownProjects[0]}"` : "";

  const anchor = employer || role || edu || "";

  // Consolidated to 1 high-signal query per category (6 Brave Search calls total)
  return {
    professional_presence: [
      employer && prevEmployer
        ? `${name} (${employer} OR ${prevEmployer}) -site:linkedin.com`
        : employer
        ? `${name} ${employer} -site:linkedin.com`
        : `${name} (${role || "leadership OR team OR profile"}) -site:linkedin.com`,
    ],
    developer_presence: [
      `(site:github.com OR site:gitlab.com OR site:stackoverflow.com OR site:huggingface.co) ${name}${project ? ` OR ${project}` : ""}`,
    ],
    publications: [
      `(site:medium.com OR site:substack.com OR site:dev.to OR site:scholar.google.com OR site:researchgate.net OR site:arxiv.org) ${name} ${edu || anchor}`.trim(),
    ],
    certifications: [
      `(site:credly.com OR site:learn.microsoft.com OR site:aws.amazon.com OR "certified" OR "certification") ${name} ${anchor}`.trim(),
    ],
    public_mentions: [
      `${name} (interview OR podcast OR speaker OR conference OR keynote OR announcement) ${anchor}`.trim(),
    ],
    personal_websites: [
      `${name} (portfolio OR "personal site" OR blog${project ? ` OR ${project}` : ""}) -site:linkedin.com`.trim(),
    ],
  };
}

declare global {
  var __footprintBraveCache:
    | Map<string, { ts: number; results: BraveWebResultItem[] }>
    | undefined;
}

const BRAVE_CACHE_TTL_MS = 15 * 60 * 1000;

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runBraveWebSearch(
  query: string,
  count = 8,
  attempt = 0
): Promise<{ results: BraveWebResultItem[]; error?: string }> {
  const apiKey = process.env.BRAVE_SEARCH_API_KEY?.trim();
  if (!apiKey) {
    return { results: [], error: "BRAVE_SEARCH_API_KEY is not configured." };
  }

  if (!globalThis.__footprintBraveCache) {
    globalThis.__footprintBraveCache = new Map();
  }
  const cacheKey = `${count}:${query}`;
  const cached = globalThis.__footprintBraveCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < BRAVE_CACHE_TTL_MS) {
    return { results: cached.results };
  }

  const endpoint = new URL("https://api.search.brave.com/res/v1/web/search");
  endpoint.searchParams.set("q", query);
  endpoint.searchParams.set("count", String(count));
  endpoint.searchParams.set("safesearch", "moderate");

  try {
    const response = await fetch(endpoint.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Accept-Encoding": "gzip",
        "X-Subscription-Token": apiKey,
      },
      signal: AbortSignal.timeout(12000),
    });

    if (response.status === 429 && attempt < 2) {
      await sleep(1100 * (attempt + 1));
      return runBraveWebSearch(query, count, attempt + 1);
    }

    if (response.status === 401 || response.status === 403) {
      return {
        results: [],
        error: "Brave Search API rejected the configured key (unauthorized).",
      };
    }

    if (!response.ok) {
      return {
        results: [],
        error: `Brave Search returned HTTP ${response.status}.`,
      };
    }

    const data = (await response.json()) as BraveSearchApiResponse;
    const results = data.web?.results ?? [];
    globalThis.__footprintBraveCache.set(cacheKey, {
      ts: Date.now(),
      results,
    });
    return { results };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Brave Search request timed out.";
    return { results: [], error: message };
  }
}

export async function searchCategory(
  category: DiscoveryCategory,
  queries: string[]
): Promise<{
  results: RawSearchResult[];
  diagnostic: CategoryDiagnostic;
}> {
  const rawResults: RawSearchResult[] = [];
  const errors: string[] = [];
  const seenUrls = new Set<string>();

  // Execute queries sequentially per category with a slight stagger to avoid 429 burst limits
  for (let i = 0; i < queries.length; i++) {
    const query = queries[i];
    if (i > 0) await sleep(350);

    const { results, error } = await runBraveWebSearch(query, 6);
    if (error) {
      errors.push(error);
      continue;
    }

    for (const item of results) {
      if (!item.url || !item.title) continue;
      // Exclude target's LinkedIn profile from secondary discovery results
      const domain = item.meta_url?.hostname || extractDomain(item.url);
      if (domain.includes("linkedin.com") && item.url.includes("/in/")) {
        continue;
      }

      const canonical = canonicalizeUrl(item.url);
      if (seenUrls.has(canonical)) continue;
      seenUrls.add(canonical);

      rawResults.push({
        id: `res_${crypto.randomBytes(5).toString("hex")}`,
        title: item.title.trim(),
        url: item.url,
        sourceDomain: domain.replace(/^www\./i, "").toLowerCase(),
        snippet: (item.description || "").replace(/<\/?[^>]+(>|$)/g, "").trim(),
        publishedDate: item.page_age || item.age,
        category,
        queryUsed: query,
      });
    }
  }

  const diagnostic: CategoryDiagnostic = {
    category,
    label: CATEGORY_LABELS[category],
    queriesExecuted: queries,
    rawCount: rawResults.length,
    deduplicatedCount: rawResults.length,
    verifiedCount: 0,
    likelyCount: 0,
    unverifiedCount: 0,
    status:
      errors.length === queries.length && rawResults.length === 0
        ? "failed"
        : rawResults.length === 0
        ? "empty"
        : errors.length > 0
        ? "partial"
        : "completed",
    error: errors.length > 0 ? errors[0] : undefined,
  };

  return { results: rawResults, diagnostic };
}
