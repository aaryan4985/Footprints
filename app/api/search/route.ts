import { NextRequest, NextResponse } from "next/server";
import type { DiscoveryCategory, RawSearchResult } from "@/types/evidence";
import { buildIdentityContext } from "@/lib/intelligence/identity-resolution";
import {
  buildCategoryQueries,
  canonicalizeUrl,
  searchCategory,
} from "@/lib/search/brave";
import {
  getApiKeyStatus,
  getSession,
  updateSession,
} from "@/lib/utils/session-store";

const ALL_CATEGORIES: DiscoveryCategory[] = [
  "professional_presence",
  "developer_presence",
  "publications",
  "certifications",
  "public_mentions",
  "personal_websites",
];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const sessionId = String(body?.sessionId || "");
    const requestedCategory = body?.category as DiscoveryCategory | undefined;

    if (!sessionId) {
      return NextResponse.json(
        { error: "sessionId is required." },
        { status: 400 }
      );
    }

    const session = getSession(sessionId);
    if (!session) {
      return NextResponse.json(
        { error: "Session not found or expired." },
        { status: 404 }
      );
    }

    const apiKeyStatus = getApiKeyStatus();
    if (!apiKeyStatus.braveConfigured) {
      return NextResponse.json(
        { error: "BRAVE_SEARCH_API_KEY is not configured." },
        { status: 400 }
      );
    }

    const identity = session.identity;
    if (!identity || !identity.fullName) {
      return NextResponse.json(
        { error: "Identity context is missing. Complete Step 1 first." },
        { status: 400 }
      );
    }

    const identityContext =
      session.identityContext || buildIdentityContext(identity);
    const queryMap = buildCategoryQueries(identityContext);

    const categoriesToRun = requestedCategory
      ? [requestedCategory]
      : ALL_CATEGORIES;

    // Run requested category(ies) cleanly in parallel with per-category error isolation
    const outcomes = await Promise.all(
      categoriesToRun.map((cat) => searchCategory(cat, queryMap[cat]))
    );

    const updated = updateSession(sessionId, (current) => {
      const seen = new Set(current.rawResults.map((r) => canonicalizeUrl(r.url)));
      const mergedResults: RawSearchResult[] = [...current.rawResults];
      const nextDiagnostics = { ...current.categoryDiagnostics };
      const warnings = [...current.warnings];

      for (const outcome of outcomes) {
        nextDiagnostics[outcome.diagnostic.category] = outcome.diagnostic;
        if (outcome.diagnostic.error) {
          warnings.push(
            `${outcome.diagnostic.label}: ${outcome.diagnostic.error}`
          );
        }
        for (const item of outcome.results) {
          const canon = canonicalizeUrl(item.url);
          if (!seen.has(canon)) {
            seen.add(canon);
            mergedResults.push(item);
          }
        }
      }

      return {
        ...current,
        identityContext,
        rawResults: mergedResults,
        categoryDiagnostics: nextDiagnostics,
        warnings: Array.from(new Set(warnings)),
        status: "searching",
      };
    });

    return NextResponse.json({
      sessionId,
      identityContext,
      resultsAdded: outcomes.flatMap((o) => o.results),
      diagnostics: outcomes.map((o) => o.diagnostic),
      totalDeduplicatedResults: updated?.rawResults.length ?? 0,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Discovery search failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
