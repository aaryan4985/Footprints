import type { EvidenceItem, RawSearchResult } from "@/types/evidence";
import type { ProfileIdentity } from "@/types/profile";
import { scrapePublicPageWithFirecrawl } from "@/lib/search/firecrawl";
import { resolveIdentityMatch } from "@/lib/intelligence/identity-resolution";

const CONFIDENCE_RANK: Record<EvidenceItem["confidence"], number> = {
  CONFIRMED: 3,
  LIKELY: 2,
  UNVERIFIED: 1,
};

const MAX_DEEP_EXTRACTIONS = 4;

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx]);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () =>
    next()
  );
  await Promise.all(workers);
  return results;
}

export async function extractAndResolveEvidence(
  rawResults: RawSearchResult[],
  identity: ProfileIdentity
): Promise<EvidenceItem[]> {
  // 1. Pre-screen every result from its Brave Search snippet first (0 external API calls)
  const preScreened = rawResults.map((raw) => ({
    raw,
    initial: resolveIdentityMatch(
      raw,
      {
        url: raw.url,
        excerpt: raw.snippet,
        publishedDate: raw.publishedDate,
        extractionSource: "search_snippet",
      },
      identity
    ),
  }));

  // 2. Select only top 4 highest-potential leads (across distinct categories) for deep page extraction
  const sortedCandidates = [...preScreened].sort(
    (a, b) => b.initial.confidenceScore - a.initial.confidenceScore
  );

  const selectedIds = new Set<string>();
  const seenCategories = new Set<string>();

  for (const item of sortedCandidates) {
    if (selectedIds.size >= MAX_DEEP_EXTRACTIONS) break;
    if (!seenCategories.has(item.raw.category)) {
      selectedIds.add(item.raw.id);
      seenCategories.add(item.raw.category);
    }
  }
  for (const item of sortedCandidates) {
    if (selectedIds.size >= MAX_DEEP_EXTRACTIONS) break;
    selectedIds.add(item.raw.id);
  }

  const deepTargets = preScreened
    .filter((item) => selectedIds.has(item.raw.id))
    .map((item) => item.raw);

  const deepResolved = await runWithConcurrency(deepTargets, 4, async (raw) => {
    const extracted = await scrapePublicPageWithFirecrawl(raw.url, raw.snippet);
    return resolveIdentityMatch(raw, extracted, identity);
  });

  const deepById = new Map(deepResolved.map((ev) => [ev.id, ev]));

  return preScreened
    .map((item) => deepById.get(item.raw.id) ?? item.initial)
    .sort((a, b) => {
      const rankDiff = CONFIDENCE_RANK[b.confidence] - CONFIDENCE_RANK[a.confidence];
      if (rankDiff !== 0) return rankDiff;
      return b.confidenceScore - a.confidenceScore;
    });
}
