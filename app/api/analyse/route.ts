import { NextRequest, NextResponse } from "next/server";
import { validateLinkedInUrl } from "@/lib/validation/linkedin";
import { extractLinkedInIdentity } from "@/lib/extraction/linkedin";
import { buildIdentityContext } from "@/lib/intelligence/identity-resolution";
import {
  createSession,
  deleteSession,
  getApiKeyStatus,
  getSession,
  updateSession,
} from "@/lib/utils/session-store";
import {
  DEMO_DIAGNOSTICS,
  DEMO_EVIDENCE,
  DEMO_IDENTITY,
  DEMO_IDENTITY_CONTEXT,
  DEMO_LINKEDIN_URL,
  DEMO_REPORT,
} from "@/lib/demo/sample-dossier";
import type { ProfileIdentity } from "@/types/profile";

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("id");
  const apiKeyStatus = getApiKeyStatus();

  if (!sessionId) {
    return NextResponse.json({ apiKeyStatus });
  }

  if (sessionId === "demo-sample") {
    return NextResponse.json({
      session: {
        id: "demo-sample",
        createdAt: DEMO_REPORT.generatedAt,
        updatedAt: DEMO_REPORT.generatedAt,
        mode: "demo",
        linkedinUrl: DEMO_LINKEDIN_URL,
        status: "completed",
        apiKeyStatus,
        identity: DEMO_IDENTITY,
        identityContext: DEMO_IDENTITY_CONTEXT,
        rawResults: [],
        evidence: DEMO_EVIDENCE,
        categoryDiagnostics: DEMO_DIAGNOSTICS,
        report: DEMO_REPORT,
        warnings: [],
      },
    });
  }

  const session = getSession(sessionId);
  if (!session) {
    return NextResponse.json(
      { error: "Research session expired or not found in active memory." },
      { status: 404 }
    );
  }

  return NextResponse.json({ session });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const isDemoRequest = Boolean(body?.demo);
    const apiKeyStatus = getApiKeyStatus();

    if (isDemoRequest) {
      const session = createSession({
        linkedinUrl: DEMO_LINKEDIN_URL,
        mode: "demo",
        status: "initialized",
      });
      updateSession(session.id, (current) => ({
        ...current,
        identity: DEMO_IDENTITY,
        identityContext: DEMO_IDENTITY_CONTEXT,
        evidence: DEMO_EVIDENCE,
        categoryDiagnostics: DEMO_DIAGNOSTICS,
        report: { ...DEMO_REPORT, sessionId: session.id },
        status: "completed",
      }));

      return NextResponse.json({
        sessionId: session.id,
        mode: "demo",
        apiKeyStatus,
      });
    }

    const validation = validateLinkedInUrl(String(body?.linkedinUrl || ""));
    if (!validation.valid || !validation.normalizedUrl || !validation.slug) {
      return NextResponse.json(
        { error: validation.error || "Invalid LinkedIn profile URL." },
        { status: 400 }
      );
    }

    // If required live keys are missing, initialize session in needs_config state cleanly
    if (!apiKeyStatus.canRunLive) {
      const session = createSession({
        linkedinUrl: validation.normalizedUrl,
        mode: "live",
        status: "needs_config",
      });
      return NextResponse.json({
        sessionId: session.id,
        mode: "live",
        status: "needs_config",
        apiKeyStatus,
      });
    }

    const session = createSession({
      linkedinUrl: validation.normalizedUrl,
      mode: "live",
      status: "initialized",
    });

    // Step 1: Attempt public LinkedIn identity extraction
    const extraction = await extractLinkedInIdentity(
      validation.normalizedUrl,
      validation.slug
    );

    const updated = updateSession(session.id, (current) => ({
      ...current,
      identity: extraction.identity ?? undefined,
      identityContext:
        extraction.identity && !extraction.needsManualIdentity
          ? buildIdentityContext(extraction.identity)
          : undefined,
      status: extraction.needsManualIdentity
        ? "needs_manual_identity"
        : "searching",
      warnings: extraction.notes ? [extraction.notes] : [],
    }));

    return NextResponse.json({
      sessionId: session.id,
      mode: "live",
      status: updated?.status,
      needsManualIdentity: extraction.needsManualIdentity,
      identity: updated?.identity,
      apiKeyStatus,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to initialize analysis.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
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

    // Switch an unconfigured or existing session into Demo Mode explicitly
    if (body?.switchToDemo) {
      const updated = updateSession(sessionId, (current) => ({
        ...current,
        mode: "demo",
        status: "completed",
        identity: DEMO_IDENTITY,
        identityContext: DEMO_IDENTITY_CONTEXT,
        evidence: DEMO_EVIDENCE,
        categoryDiagnostics: DEMO_DIAGNOSTICS,
        report: { ...DEMO_REPORT, sessionId },
      }));
      return NextResponse.json({ session: updated });
    }

    // Manual identity context submission when LinkedIn extraction fails/is gated
    const fullName = String(body?.identity?.fullName || "").trim();
    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { error: "Full name is required to continue web discovery." },
        { status: 400 }
      );
    }

    const slug = session.identity?.slug || "manual-profile";
    const manualIdentity: ProfileIdentity = {
      linkedinUrl: session.linkedinUrl,
      slug,
      fullName,
      headline: String(body?.identity?.headline || "").trim(),
      currentEmployer: String(body?.identity?.currentEmployer || "").trim(),
      location: String(body?.identity?.location || "").trim(),
      education: Array.isArray(body?.identity?.education)
        ? body.identity.education.map(String).filter(Boolean)
        : [],
      previousEmployers: Array.isArray(body?.identity?.previousEmployers)
        ? body.identity.previousEmployers.map(String).filter(Boolean)
        : [],
      skills: Array.isArray(body?.identity?.skills)
        ? body.identity.skills.map(String).filter(Boolean)
        : [],
      knownProjects: Array.isArray(body?.identity?.knownProjects)
        ? body.identity.knownProjects.map(String).filter(Boolean)
        : [],
      publicSummary: String(body?.identity?.publicSummary || "").trim(),
      extractionMethod: "manual",
      extractionNotes: "Identity context provided or verified manually by researcher.",
    };

    const identityContext = buildIdentityContext(manualIdentity);

    const updated = updateSession(sessionId, (current) => ({
      ...current,
      identity: manualIdentity,
      identityContext,
      status: "searching",
    }));

    return NextResponse.json({ session: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update session identity.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("id");
  if (!sessionId) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }
  deleteSession(sessionId);
  return NextResponse.json({ cleared: true });
}
