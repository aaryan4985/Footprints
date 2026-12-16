"use client";

import * as React from "react";
import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, AlertCircle } from "lucide-react";
import type { DiscoveryCategory, RawSearchResult } from "@/types/evidence";
import type { ResearchSession } from "@/types/research";
import { Navbar } from "@/components/landing/Navbar";
import { ConfigNoticePanel } from "@/components/research/ConfigNoticePanel";
import { ManualIdentityForm } from "@/components/research/ManualIdentityForm";
import {
  InvestigationProgress,
  type ProgressStepItem,
} from "@/components/research/InvestigationProgress";
import { ReportDashboard } from "@/components/report/ReportDashboard";
import { DEMO_EVIDENCE, DEMO_REPORT } from "@/lib/demo/sample-dossier";

const INITIAL_STEPS: ProgressStepItem[] = [
  { key: "extract_profile", label: "Extracting profile information", status: "pending" },
  { key: "build_context", label: "Building identity context", status: "pending" },
  { key: "search_professional", label: "Searching professional sources", status: "pending" },
  { key: "search_developer", label: "Discovering technical profiles", status: "pending" },
  { key: "search_publications", label: "Checking publications", status: "pending" },
  { key: "search_certifications", label: "Checking certifications", status: "pending" },
  { key: "search_mentions", label: "Scanning public mentions & events", status: "pending" },
  { key: "search_websites", label: "Discovering personal websites", status: "pending" },
  { key: "resolve_identity", label: "Resolving identity matches", status: "pending" },
  { key: "analyse_evidence", label: "Analysing evidence", status: "pending" },
  { key: "prepare_report", label: "Preparing report", status: "pending" },
];

const CATEGORY_TO_STEP: Record<DiscoveryCategory, ProgressStepItem["key"]> = {
  professional_presence: "search_professional",
  developer_presence: "search_developer",
  publications: "search_publications",
  certifications: "search_certifications",
  public_mentions: "search_mentions",
  personal_websites: "search_websites",
};

export function ResearchSessionClient({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [session, setSession] = React.useState<ResearchSession | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [steps, setSteps] = React.useState<ProgressStepItem[]>(INITIAL_STEPS);
  const [discoveredLeads, setDiscoveredLeads] = React.useState<RawSearchResult[]>([]);
  const [warnings, setWarnings] = React.useState<string[]>([]);
  const [isSwitchingDemo, setIsSwitchingDemo] = React.useState(false);
  const [isSubmittingManual, setIsSubmittingManual] = React.useState(false);
  const [demoPlaybackComplete, setDemoPlaybackComplete] = React.useState(false);

  const pipelineStartedRef = React.useRef(false);

  const updateStep = React.useCallback(
    (
      key: ProgressStepItem["key"],
      status: ProgressStepItem["status"],
      detail?: string
    ) => {
      setSteps((prev) =>
        prev.map((s) =>
          s.key === key ? { ...s, status, detail: detail ?? s.detail } : s
        )
      );
    },
    []
  );

  const runLivePipeline = React.useCallback(
    async (activeSession: ResearchSession) => {
      if (pipelineStartedRef.current) return;
      pipelineStartedRef.current = true;

      updateStep(
        "extract_profile",
        "completed",
        activeSession.identity?.extractionMethod === "manual"
          ? "Manual identity verified"
          : "Public profile metadata parsed"
      );
      updateStep("build_context", "running", "Formulating query vectors");

      const categories: DiscoveryCategory[] = [
        "professional_presence",
        "developer_presence",
        "publications",
        "certifications",
        "public_mentions",
        "personal_websites",
      ];

      const searchLabel = activeSession.apiKeyStatus.braveConfigured
        ? "Querying Brave Search"
        : "Querying open public APIs";
      for (const cat of categories) {
        updateStep(CATEGORY_TO_STEP[cat], "running", searchLabel);
      }

      const executeCategory = async (cat: DiscoveryCategory) => {
        try {
          const res = await fetch("/api/search", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId: activeSession.id, category: cat }),
          });
          const data = await res.json();
          if (!res.ok) {
            updateStep(CATEGORY_TO_STEP[cat], "warning", data.error || "Search error");
            setWarnings((w) => [...w, `${cat}: ${data.error || "Search error"}`]);
            return;
          }

          if (data.identityContext) {
            updateStep(
              "build_context",
              "completed",
              `${data.identityContext.contextQueries.length} disambiguation vectors`
            );
          }

          const added = (data.resultsAdded || []) as RawSearchResult[];
          if (added.length > 0) {
            setDiscoveredLeads((prev) => {
              const seen = new Set(prev.map((p) => p.url));
              const next = [...prev];
              for (const item of added) {
                if (!seen.has(item.url)) {
                  seen.add(item.url);
                  next.push(item);
                }
              }
              return next;
            });
          }

          const diag = data.diagnostics?.[0];
          if (diag?.error) {
            updateStep(CATEGORY_TO_STEP[cat], "warning", diag.error);
            setWarnings((w) => [...w, `${diag.label}: ${diag.error}`]);
          } else {
            updateStep(
              CATEGORY_TO_STEP[cat],
              "completed",
              `${added.length} deduplicated leads`
            );
          }
        } catch {
          updateStep(CATEGORY_TO_STEP[cat], "failed", "Request timed out");
        }
      };

      await Promise.all(categories.slice(0, 3).map(executeCategory));
      await Promise.all(categories.slice(3, 6).map(executeCategory));

      updateStep("build_context", "completed", "Identity vectors executed");
      updateStep(
        "resolve_identity",
        "running",
        "Extracting public pages & scoring signals"
      );
      updateStep("analyse_evidence", "running", "Evaluating corroborating proof");

      try {
        const extractRes = await fetch("/api/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: activeSession.id }),
        });
        const extractData = await extractRes.json();
        if (!extractRes.ok) {
          throw new Error(extractData.error || "Evidence extraction failed");
        }
        const evList = extractData.evidence || [];
        const confirmed = evList.filter(
          (e: { confidence: string }) => e.confidence === "CONFIRMED"
        ).length;
        updateStep(
          "resolve_identity",
          "completed",
          `${confirmed} confirmed / ${evList.length} evaluated`
        );
        updateStep(
          "analyse_evidence",
          "completed",
          "Attribution grading finalized"
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Extraction error";
        updateStep("resolve_identity", "failed", msg);
        updateStep("analyse_evidence", "failed", msg);
        setLoadError(msg);
        return;
      }

      updateStep(
        "prepare_report",
        "running",
        "Synthesizing evidence-bound dossier"
      );
      try {
        const repRes = await fetch("/api/report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: activeSession.id }),
        });
        const repData = await repRes.json();
        if (!repRes.ok || !repData.report) {
          throw new Error(repData.error || "Report generation failed");
        }
        updateStep("prepare_report", "completed", "Dossier ready");
        setSession((prev) =>
          prev ? { ...prev, status: "completed", report: repData.report } : prev
        );
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Report generation error";
        updateStep("prepare_report", "failed", msg);
        setLoadError(msg);
      }
    },
    [updateStep]
  );

  const runDemoWalkthrough = React.useCallback(async () => {
    if (pipelineStartedRef.current) return;
    pipelineStartedRef.current = true;

    const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const sequence: {
      key: ProgressStepItem["key"];
      detail: string;
      leadIndex?: number;
    }[] = [
      { key: "extract_profile", detail: "Loaded sample profile identity" },
      { key: "build_context", detail: "4 disambiguation vectors", leadIndex: 0 },
      { key: "search_professional", detail: "1 confirmed lead", leadIndex: 1 },
      { key: "search_developer", detail: "1 confirmed lead", leadIndex: 2 },
      { key: "search_publications", detail: "1 confirmed lead", leadIndex: 3 },
      { key: "search_certifications", detail: "1 likely match", leadIndex: 4 },
      { key: "search_mentions", detail: "1 confirmed, 1 unverified", leadIndex: 5 },
      { key: "search_websites", detail: "1 confirmed blog" },
      { key: "resolve_identity", detail: "5 confirmed, 1 likely, 1 unverified" },
      { key: "analyse_evidence", detail: "Evidence citations verified" },
      { key: "prepare_report", detail: "Sample dossier ready" },
    ];

    for (const item of sequence) {
      updateStep(item.key, "running");
      await pause(140);
      if (item.leadIndex !== undefined && DEMO_EVIDENCE[item.leadIndex]) {
        const ev = DEMO_EVIDENCE[item.leadIndex];
        setDiscoveredLeads((prev) => [
          ...prev,
          {
            id: ev.id,
            title: ev.title,
            url: ev.url,
            sourceDomain: ev.sourceDomain,
            snippet: ev.relevantExcerpt,
            publishedDate: ev.publishedDate,
            category: ev.category,
            queryUsed: "sample-demo-query",
          },
        ]);
      }
      updateStep(item.key, "completed", item.detail);
    }

    setDemoPlaybackComplete(true);
  }, [updateStep]);

  React.useEffect(() => {
    let cancelled = false;

    async function loadSession() {
      try {
        const res = await fetch(`/api/analyse?id=${encodeURIComponent(id)}`);
        const data = await res.json();
        if (!res.ok || !data.session) {
          if (!cancelled) {
            setLoadError(
              data.error || "Research session expired or not found in memory."
            );
          }
          return;
        }

        const loaded: ResearchSession = data.session;
        if (cancelled) return;
        setSession(loaded);

        if (loaded.mode === "demo") {
          void runDemoWalkthrough();
          return;
        }

        if (loaded.status === "completed" && loaded.report) {
          return;
        }

        if (loaded.status === "searching" && loaded.identity?.fullName) {
          void runLivePipeline(loaded);
        }
      } catch {
        if (!cancelled) {
          setLoadError("Unable to reach research session endpoint.");
        }
      }
    }

    void loadSession();
    return () => {
      cancelled = true;
    };
  }, [id, runDemoWalkthrough, runLivePipeline]);

  async function handleSwitchToDemo() {
    setIsSwitchingDemo(true);
    try {
      const res = await fetch("/api/analyse", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: id, switchToDemo: true }),
      });
      const data = await res.json();
      if (data.session) {
        pipelineStartedRef.current = false;
        setSteps(INITIAL_STEPS);
        setDiscoveredLeads([]);
        setDemoPlaybackComplete(false);
        setSession(data.session);
        void runDemoWalkthrough();
      }
    } finally {
      setIsSwitchingDemo(false);
    }
  }

  async function handleManualIdentitySubmit(payload: {
    fullName: string;
    headline: string;
    currentEmployer: string;
    location: string;
    education: string[];
    previousEmployers: string[];
    skills: string[];
    knownProjects: string[];
  }) {
    setIsSubmittingManual(true);
    try {
      const res = await fetch("/api/analyse", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: id, identity: payload }),
      });
      const data = await res.json();
      if (res.ok && data.session) {
        setSession(data.session);
        pipelineStartedRef.current = false;
        void runLivePipeline(data.session);
      } else {
        setLoadError(data.error || "Failed to save identity context.");
      }
    } finally {
      setIsSubmittingManual(false);
    }
  }

  async function handleClearResearch() {
    await fetch(`/api/analyse?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => {});
    router.push("/");
  }

  const activeReport =
    session?.report || (session?.mode === "demo" ? DEMO_REPORT : undefined);

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0B0A]">
      <Navbar />

      <main className="flex-1 px-6 lg:px-8">
        <div className="mx-auto max-w-6xl pt-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#898D87] hover:text-[#C5F82A] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>New Investigation</span>
          </Link>
        </div>

        {loadError && (
          <div className="mx-auto max-w-3xl py-12">
            <div className="border border-red-900/60 bg-red-950/20 p-6 space-y-4">
              <div className="flex items-center gap-2 font-mono text-xs text-red-300 uppercase tracking-wider">
                <AlertCircle className="h-4 w-4" />
                <span>Investigation Interrupted</span>
              </div>
              <p className="text-sm text-[#E2E5DF]">{loadError}</p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/"
                  className="border border-[#2A2E28] bg-[#141714] px-4 py-2 text-xs text-[#F1F2EE] hover:border-[#C5F82A]"
                >
                  Return Home
                </Link>
                <button
                  type="button"
                  onClick={handleSwitchToDemo}
                  className="bg-[#C5F82A] px-4 py-2 text-xs font-semibold text-[#0A0B0A] cursor-pointer"
                >
                  Inspect Demo Mode Instead
                </button>
              </div>
            </div>
          </div>
        )}

        {!loadError && !session && (
          <div className="mx-auto max-w-6xl py-20 font-mono text-xs text-[#898D87]">
            Loading volatile research session…
          </div>
        )}

        {!loadError && session?.status === "needs_config" && (
          <ConfigNoticePanel
            apiKeyStatus={session.apiKeyStatus}
            linkedinUrl={session.linkedinUrl}
            onSwitchToDemo={handleSwitchToDemo}
            isSwitching={isSwitchingDemo}
          />
        )}

        {!loadError && session?.status === "needs_manual_identity" && (
          <ManualIdentityForm
            initialIdentity={session.identity}
            linkedinUrl={session.linkedinUrl}
            onSubmit={handleManualIdentitySubmit}
            isSubmitting={isSubmittingManual}
          />
        )}

        {!loadError &&
          session &&
          session.status !== "needs_config" &&
          session.status !== "needs_manual_identity" &&
          ((session.mode === "demo" && !demoPlaybackComplete) ||
            (session.mode === "live" && session.status !== "completed")) && (
            <InvestigationProgress
              steps={steps}
              identity={session.identity}
              discoveredLeads={discoveredLeads}
              warnings={warnings}
              isDemo={session.mode === "demo"}
            />
          )}

        {!loadError &&
          session &&
          activeReport &&
          ((session.mode === "demo" && demoPlaybackComplete) ||
            (session.mode === "live" && session.status === "completed")) && (
            <ReportDashboard
              report={activeReport}
              onClearResearch={handleClearResearch}
            />
          )}
      </main>
    </div>
  );
}
