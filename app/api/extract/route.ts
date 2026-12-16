import { NextRequest, NextResponse } from "next/server";
import type { DiscoveryCategory } from "@/types/evidence";
import { extractAndResolveEvidence } from "@/lib/intelligence/evidence";
import { getSession, updateSession } from "@/lib/utils/session-store";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const sessionId = String(body?.sessionId || "");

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

    if (!session.identity) {
      return NextResponse.json(
        { error: "Identity not extracted yet." },
        { status: 400 }
      );
    }

    updateSession(sessionId, (current) => ({
      ...current,
      status: "extracting",
    }));

    const evidence = await extractAndResolveEvidence(
      session.rawResults,
      session.identity
    );

    const updated = updateSession(sessionId, (current) => {
      const nextDiagnostics = { ...current.categoryDiagnostics };

      for (const cat of Object.keys(nextDiagnostics) as DiscoveryCategory[]) {
        const catItems = evidence.filter((e) => e.category === cat);
        nextDiagnostics[cat] = {
          ...nextDiagnostics[cat],
          verifiedCount: catItems.filter((e) => e.confidence === "CONFIRMED")
            .length,
          likelyCount: catItems.filter((e) => e.confidence === "LIKELY").length,
          unverifiedCount: catItems.filter(
            (e) => e.confidence === "UNVERIFIED"
          ).length,
        };
      }

      return {
        ...current,
        evidence,
        categoryDiagnostics: nextDiagnostics,
        status: "generating_report",
      };
    });

    return NextResponse.json({
      sessionId,
      evidence: updated?.evidence ?? evidence,
      categoryDiagnostics: updated?.categoryDiagnostics,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Evidence extraction failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
