import { NextRequest, NextResponse } from "next/server";
import { generateStructuredReport } from "@/lib/intelligence/report-generator";
import {
  getApiKeyStatus,
  getSession,
  updateSession,
} from "@/lib/utils/session-store";

export async function POST(request: NextRequest) {
  let sessionId = "";
  try {
    const body = await request.json();
    sessionId = String(body?.sessionId || "");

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
    if (apiKeyStatus.llmProvider === "none") {
      return NextResponse.json(
        { error: "GROQ_API_KEY or OPENAI_API_KEY is not configured." },
        { status: 400 }
      );
    }

    if (!session.identity) {
      return NextResponse.json(
        { error: "Identity context is missing." },
        { status: 400 }
      );
    }

    const report = await generateStructuredReport({
      sessionId,
      identity: session.identity,
      evidence: session.evidence,
      diagnostics: session.categoryDiagnostics,
    });

    updateSession(sessionId, (current) => ({
      ...current,
      report,
      status: "completed",
    }));

    return NextResponse.json({ sessionId, report });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to synthesize final report.";
    if (sessionId) {
      updateSession(sessionId, (current) => ({
        ...current,
        status: "error",
        error: message,
      }));
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
