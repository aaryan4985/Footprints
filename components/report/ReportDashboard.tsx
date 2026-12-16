"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Download,
  Copy,
  Check,
  Trash2,
  ExternalLink,
  ArrowUpRight,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import type { FootprintReport } from "@/types/report";
import type { IdentityConfidence } from "@/types/evidence";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExpandableFinding } from "@/components/ui/collapsible";
import { ConfidenceBadge } from "@/components/report/ConfidenceBadge";
import {
  exportReportToPdf,
  formatReportSummaryText,
} from "@/lib/utils/export-report";

const REPORT_SECTIONS = [
  { id: "overview", num: "01", label: "Profile Overview" },
  { id: "role", num: "02", label: "What They Actually Do" },
  { id: "timeline", num: "03", label: "Career Timeline" },
  { id: "footprint", num: "04", label: "Digital Footprint" },
  { id: "projects", num: "05", label: "Projects & Publications" },
  { id: "certifications", num: "06", label: "Certifications" },
  { id: "mentions", num: "07", label: "Public Mentions" },
  { id: "gaps", num: "08", label: "Research Gaps" },
  { id: "sources", num: "09", label: "Sources" },
];

export function ReportDashboard({
  report,
  onClearResearch,
}: {
  report: FootprintReport;
  onClearResearch: () => void;
}) {
  const [copied, setCopied] = React.useState(false);
  const [exportingPdf, setExportingPdf] = React.useState(false);
  const [sourceFilter, setSourceFilter] = React.useState<
    "ALL" | IdentityConfidence
  >("ALL");

  const confirmedCount = report.sources.filter(
    (s) => s.confidence === "CONFIRMED"
  ).length;
  const likelyCount = report.sources.filter(
    (s) => s.confidence === "LIKELY"
  ).length;
  const unverifiedCount = report.sources.filter(
    (s) => s.confidence === "UNVERIFIED"
  ).length;

  const filteredSources =
    sourceFilter === "ALL"
      ? report.sources
      : report.sources.filter((s) => s.confidence === sourceFilter);

  async function handleCopySummary() {
    const text = formatReportSummaryText(report);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  }

  function handleExportPdf() {
    setExportingPdf(true);
    try {
      exportReportToPdf(report);
    } finally {
      setTimeout(() => setExportingPdf(false), 400);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-6xl py-8 sm:py-12 space-y-10"
    >
      {/* Demo / Ephemeral Notice */}
      {report.isDemo && (
        <div className="border border-sky-500/35 bg-sky-500/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-sky-200">
            <Badge variant="demo">DEMO MODE</Badge>
            <span>
              Viewing sample demonstration dossier. No live search queries were
              executed against external profiles.
            </span>
          </div>
          <span className="font-mono text-[10px] text-sky-300/80 uppercase tracking-wider">
            SAMPLE EVIDENCE DATASET
          </span>
        </div>
      )}

      {/* Top Dossier Header & Action Toolbar */}
      <div className="border-b border-[#222521] pb-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.15em] text-[#898D87]">
              <span className="text-[#C5F82A]">DOSSIER // {report.sessionId}</span>
              <span>•</span>
              <span>{confirmedCount} CONFIRMED</span>
              <span>•</span>
              <span>{likelyCount} LIKELY</span>
              <span>•</span>
              <span>{unverifiedCount} UNVERIFIED</span>
            </div>

            <h1 className="font-editorial text-4xl sm:text-5xl text-[#F1F2EE] tracking-tight">
              {report.profileOverview.name}
            </h1>

            <p className="text-sm sm:text-base text-[#B5B9B2] max-w-2xl">
              {report.profileOverview.headline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={handleExportPdf}
              disabled={exportingPdf}
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exportingPdf ? "Generating PDF..." : "Export PDF"}</span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleCopySummary}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#C5F82A]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Summary</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={onClearResearch}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Research</span>
            </Button>
          </div>
        </div>

        <div className="border border-[#222521] bg-[#0F110F] p-5">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#C5F82A] mb-2">
            EXECUTIVE ASSESSMENT
          </div>
          <p className="text-sm text-[#E2E5DF] leading-relaxed">
            {report.executiveAssessment}
          </p>
        </div>
      </div>

      {/* Main Asymmetric Layout: Left Sticky Index + Right 9 Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="lg:col-span-3">
          <div className="lg:sticky lg:top-24 space-y-6">
            <nav
              aria-label="Report sections"
              className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 border-b lg:border-b-0 border-[#1E211D]"
            >
              {REPORT_SECTIONS.map((sec) => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  className="flex items-center gap-2.5 px-2.5 py-2 text-xs text-[#898D87] hover:text-[#F1F2EE] hover:bg-[#121412] transition-colors whitespace-nowrap"
                >
                  <span className="font-mono text-[10px] text-[#C5F82A]">
                    {sec.num}
                  </span>
                  <span>{sec.label}</span>
                </a>
              ))}
            </nav>

            <div className="hidden lg:block border border-[#222521] bg-[#0D0F0D] p-4 space-y-2 text-[11px] text-[#898D87]">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#B8BCB5]">
                EVIDENCE STANDARD
              </div>
              <p className="leading-relaxed">
                CONFIRMED links require independent employer, education, project,
                or cross-domain proof. Name matches alone remain UNVERIFIED.
              </p>
            </div>
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-14">
          {/* 1. PROFILE OVERVIEW */}
          <section id="overview" className="scroll-mt-24 space-y-5">
            <SectionHeader num="01" title="Profile Overview" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-[#222521] border border-[#222521]">
              <OverviewCell
                label="Subject Name"
                value={report.profileOverview.name}
              />
              <OverviewCell
                label="Current Employer"
                value={report.profileOverview.currentEmployer}
              />
              <OverviewCell
                label="Broad Location"
                value={report.profileOverview.broadLocation}
              />
              <div className="bg-[#0D0F0D] p-4 space-y-1">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E736C]">
                  Profile Source
                </div>
                <a
                  href={report.profileOverview.profileSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-[#C5F82A] hover:underline break-all"
                >
                  <span>{report.profileOverview.profileSourceUrl}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
                <div className="font-mono text-[10px] text-[#7D827B]">
                  Method: {report.profileOverview.extractionMethod}
                </div>
              </div>
            </div>
            <div className="border border-[#222521] bg-[#0D0F0D] p-5 space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E736C]">
                Experience Summary
              </div>
              <p className="text-sm text-[#D5D8D2] leading-relaxed">
                {report.profileOverview.experienceSummary}
              </p>
            </div>
          </section>

          {/* 2. WHAT THEY ACTUALLY DO */}
          <section id="role" className="scroll-mt-24 space-y-5">
            <SectionHeader num="02" title="What They Actually Do" />
            <p className="text-sm text-[#D5D8D2] leading-relaxed">
              {report.whatTheyActuallyDo.summary}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-[#222521] bg-[#0D0F0D] p-4 space-y-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#898D87]">
                  Technical Domains
                </div>
                {report.whatTheyActuallyDo.technicalDomains.length === 0 ? (
                  <p className="text-xs text-[#6E736C]">
                    No verified technical domains recorded.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {report.whatTheyActuallyDo.technicalDomains.map((d) => (
                      <Badge key={d}>{d}</Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="border border-[#222521] bg-[#0D0F0D] p-4 space-y-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#898D87]">
                  Leadership & Management
                </div>
                {report.whatTheyActuallyDo.leadershipAndManagement.length ===
                0 ? (
                  <p className="text-xs text-[#6E736C]">
                    No verified management scope documented publicly.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-[#C5C9C2]">
                    {report.whatTheyActuallyDo.leadershipAndManagement.map(
                      (item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-[#C5F82A] mt-0.5">•</span>
                          <span>{item}</span>
                        </li>
                      )
                    )}
                  </ul>
                )}
              </div>
            </div>

            {/* Confirmed vs Inferred Split */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-[#C5F82A]/25 bg-[#0D100C] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#C5F82A]">
                    Confirmed Responsibilities
                  </span>
                  <Badge variant="confirmed">FACTUAL</Badge>
                </div>
                {report.whatTheyActuallyDo.confirmedResponsibilities.length ===
                0 ? (
                  <p className="text-xs text-[#7D827B]">
                    No directly confirmed responsibility statements available.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {report.whatTheyActuallyDo.confirmedResponsibilities.map(
                      (item, idx) => (
                        <div
                          key={idx}
                          className="border-t border-[#1D221B] pt-3 first:border-t-0 first:pt-0 space-y-1.5"
                        >
                          <p className="text-xs text-[#F1F2EE] leading-relaxed">
                            {item.statement}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {item.citations.map((c) => (
                              <a
                                key={c.evidenceId}
                                href={c.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-[10px] text-[#C5F82A] hover:underline"
                              >
                                <span>{c.sourceDomain}</span>
                                <ArrowUpRight className="h-2.5 w-2.5" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>

              <div className="border border-amber-500/25 bg-[#100F0C] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-amber-300">
                    Inferred Responsibilities
                  </span>
                  <Badge variant="likely">INFERENCE</Badge>
                </div>
                {report.whatTheyActuallyDo.inferredResponsibilities.length ===
                0 ? (
                  <p className="text-xs text-[#7D827B]">
                    No secondary inferences drawn beyond confirmed facts.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {report.whatTheyActuallyDo.inferredResponsibilities.map(
                      (item, idx) => (
                        <div
                          key={idx}
                          className="border-t border-[#26221A] pt-3 first:border-t-0 first:pt-0 space-y-1.5"
                        >
                          <p className="text-xs text-[#E6E4DD] leading-relaxed">
                            {item.statement}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {item.citations.map((c) => (
                              <a
                                key={c.evidenceId}
                                href={c.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-300 hover:underline"
                              >
                                <span>{c.sourceDomain}</span>
                                <ArrowUpRight className="h-2.5 w-2.5" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>

            {report.whatTheyActuallyDo.documentedProjectsSummary.length > 0 && (
              <div className="border border-[#222521] bg-[#0D0F0D] p-4 space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#898D87]">
                  Documented Projects
                </div>
                <ul className="space-y-1.5 text-xs text-[#C5C9C2]">
                  {report.whatTheyActuallyDo.documentedProjectsSummary.map(
                    (proj, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[#C5F82A]">—</span>
                        <span>{proj}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}
          </section>

          {/* 3. CAREER TIMELINE */}
          <section id="timeline" className="scroll-mt-24 space-y-5">
            <SectionHeader num="03" title="Career Timeline" />
            {report.careerTimeline.length === 0 ? (
              <EmptyState message="No corroborated employer timeline entries beyond the initial profile context." />
            ) : (
              <div className="border-l border-[#282C26] pl-5 space-y-6">
                {report.careerTimeline.map((entry, idx) => (
                  <div key={idx} className="relative space-y-2">
                    <span className="absolute -left-[25px] top-1.5 h-2 w-2 bg-[#C5F82A]" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[#F1F2EE]">
                          {entry.title}{" "}
                          <span className="text-[#898D87] font-normal">
                            at {entry.employer}
                          </span>
                        </h3>
                        <div className="font-mono text-[11px] text-[#898D87]">
                          {entry.timeframe}
                          {entry.location ? ` • ${entry.location}` : ""}
                        </div>
                      </div>
                      <ConfidenceBadge confidence={entry.confidence} />
                    </div>
                    <p className="text-xs text-[#C5C9C2] leading-relaxed">
                      {entry.summary}
                    </p>
                    {entry.citations.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {entry.citations.map((c) => (
                          <a
                            key={c.evidenceId}
                            href={c.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 border border-[#242823] bg-[#121412] px-2 py-0.5 font-mono text-[10px] text-[#B8BCB5] hover:border-[#C5F82A]/50 hover:text-[#C5F82A]"
                          >
                            <span>{c.sourceDomain}</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 4. DIGITAL FOOTPRINT */}
          <section id="footprint" className="scroll-mt-24 space-y-5">
            <SectionHeader num="04" title="Digital Footprint" />
            {report.digitalFootprint.length === 0 ? (
              <EmptyState message="No external public professional profiles were verified." />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {report.digitalFootprint.map((prof, idx) => (
                  <a
                    key={idx}
                    href={prof.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group border border-[#222521] bg-[#0D0F0D] p-4 space-y-2 transition-colors hover:border-[#C5F82A]/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#F1F2EE] group-hover:text-[#C5F82A]">
                        {prof.platform}
                      </span>
                      <ConfidenceBadge confidence={prof.confidence} />
                    </div>
                    <div className="font-mono text-[11px] text-[#9A9E98] truncate">
                      {prof.handleOrLabel}
                    </div>
                    <p className="text-xs text-[#898D87] leading-relaxed">
                      {prof.evidenceSummary}
                    </p>
                  </a>
                ))}
              </div>
            )}
          </section>

          {/* 5. PROJECTS & PUBLICATIONS */}
          <section id="projects" className="scroll-mt-24 space-y-5">
            <SectionHeader num="05" title="Projects & Publications" />
            {report.projectsAndPublications.length === 0 ? (
              <EmptyState message="No verified public projects, articles, or research publications discovered." />
            ) : (
              <div className="space-y-3">
                {report.projectsAndPublications.map((item, idx) => (
                  <ExpandableFinding
                    key={idx}
                    defaultOpen={idx === 0}
                    badge={
                      <>
                        <ConfidenceBadge confidence={item.confidence} />
                        <Badge>{item.type}</Badge>
                      </>
                    }
                    title={item.title}
                    subtitle={`${item.publisherOrHost}${
                      item.date ? ` • ${item.date}` : ""
                    }`}
                  >
                    <div className="space-y-2.5">
                      <p className="leading-relaxed">{item.summary}</p>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#C5F82A] hover:underline break-all"
                      >
                        <span>{item.url}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </div>
                  </ExpandableFinding>
                ))}
              </div>
            )}
          </section>

          {/* 6. CERTIFICATIONS & ACHIEVEMENTS */}
          <section id="certifications" className="scroll-mt-24 space-y-5">
            <SectionHeader num="06" title="Certifications & Achievements" />
            {report.certificationsAndAchievements.length === 0 ? (
              <EmptyState message="No verified public certifications or credential badges surfaced in indexed registries." />
            ) : (
              <div className="divide-y divide-[#1E211D] border border-[#222521] bg-[#0D0F0D]">
                {report.certificationsAndAchievements.map((cert, idx) => (
                  <div
                    key={idx}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-sm font-medium text-[#F1F2EE]">
                        {cert.title}
                      </div>
                      <div className="font-mono text-[11px] text-[#898D87]">
                        {cert.issuer}
                        {cert.date ? ` • ${cert.date}` : ""} •{" "}
                        {cert.verificationSource}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <ConfidenceBadge confidence={cert.confidence} />
                      <a
                        href={cert.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-[#C5F82A] hover:underline"
                      >
                        <span>Verify</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 7. PUBLIC MENTIONS */}
          <section id="mentions" className="scroll-mt-24 space-y-5">
            <SectionHeader num="07" title="Public Mentions" />
            {report.publicMentions.length === 0 ? (
              <EmptyState message="No verified news, interview, conference, or podcast appearances discovered." />
            ) : (
              <div className="space-y-3">
                {report.publicMentions.map((m, idx) => (
                  <ExpandableFinding
                    key={idx}
                    badge={
                      <>
                        <ConfidenceBadge confidence={m.confidence} />
                        <Badge>{m.medium}</Badge>
                      </>
                    }
                    title={m.title}
                    subtitle={`${m.outlet}${m.date ? ` • ${m.date}` : ""}`}
                  >
                    <div className="space-y-2.5">
                      <p className="leading-relaxed">{m.excerpt}</p>
                      <a
                        href={m.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#C5F82A] hover:underline break-all"
                      >
                        <span>{m.url}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </div>
                  </ExpandableFinding>
                ))}
              </div>
            )}
          </section>

          {/* 8. RESEARCH GAPS */}
          <section id="gaps" className="scroll-mt-24 space-y-5">
            <SectionHeader num="08" title="Research Gaps" />
            <div className="border border-[#222521] bg-[#0D0F0D] divide-y divide-[#1C1F1B]">
              {report.researchGaps.map((gap) => (
                <div
                  key={gap.category}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {gap.status === "verified_found" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#C5F82A]" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5 text-[#898D87]" />
                      )}
                      <span className="text-xs font-semibold text-[#F1F2EE]">
                        {gap.categoryLabel}
                      </span>
                      <span className="font-mono text-[10px] text-[#6E736C]">
                        ({gap.queriesChecked} queries)
                      </span>
                    </div>
                    <p className="text-xs text-[#898D87]">{gap.note}</p>
                  </div>
                  <Badge
                    variant={
                      gap.status === "verified_found"
                        ? "confirmed"
                        : gap.status === "api_limited"
                        ? "error"
                        : "unverified"
                    }
                  >
                    {gap.status.replace(/_/g, " ")}
                  </Badge>
                </div>
              ))}
            </div>
          </section>

          {/* 9. SOURCES */}
          <section id="sources" className="scroll-mt-24 space-y-5 pb-16">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#222521] pb-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-[#C5F82A]">09</span>
                <h2 className="font-editorial text-2xl text-[#F1F2EE]">
                  Sources & Evidence Ledger
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(["ALL", "CONFIRMED", "LIKELY", "UNVERIFIED"] as const).map(
                  (filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setSourceFilter(filter)}
                      className={`px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider border transition-colors cursor-pointer ${
                        sourceFilter === filter
                          ? "border-[#C5F82A] bg-[#C5F82A]/10 text-[#C5F82A]"
                          : "border-[#242823] bg-[#0F110F] text-[#898D87] hover:text-[#F1F2EE]"
                      }`}
                    >
                      {filter}
                    </button>
                  )
                )}
              </div>
            </div>

            {filteredSources.length === 0 ? (
              <EmptyState message="No sources match the selected confidence filter." />
            ) : (
              <div className="space-y-2.5">
                {filteredSources.map((src) => (
                  <ExpandableFinding
                    key={src.id}
                    badge={
                      <>
                        <ConfidenceBadge confidence={src.confidence} />
                        <Badge>{src.category.replace("_", " ")}</Badge>
                        {src.publishedDate && (
                          <span className="font-mono text-[10px] text-[#6E736C]">
                            {src.publishedDate}
                          </span>
                        )}
                      </>
                    }
                    title={src.title}
                    subtitle={src.url}
                  >
                    <div className="space-y-3">
                      <div>
                        <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E736C] mb-1">
                          Captured Excerpt
                        </div>
                        <p className="text-xs text-[#D5D8D2] leading-relaxed">
                          {src.relevantExcerpt}
                        </p>
                      </div>
                      <div>
                        <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E736C] mb-1">
                          Identity Resolution Reasoning
                        </div>
                        <p className="text-xs text-[#9A9E98] leading-relaxed">
                          {src.evidenceReasoning}
                        </p>
                      </div>
                      <div className="pt-1">
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#C5F82A] hover:underline break-all"
                        >
                          <span>Open Original Source ({src.sourceDomain})</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </div>
                    </div>
                  </ExpandableFinding>
                ))}
              </div>
            )}

            <div className="pt-4 font-mono text-[11px] text-[#6E736C]">
              {report.methodologyNote}
            </div>
          </section>
        </div>
      </div>
    </motion.div>
  );
}

function SectionHeader({ num, title }: { num: string; title: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-[#222521] pb-3">
      <span className="font-mono text-xs text-[#C5F82A]">{num}</span>
      <h2 className="font-editorial text-2xl sm:text-3xl text-[#F1F2EE]">
        {title}
      </h2>
    </div>
  );
}

function OverviewCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#0D0F0D] p-4 space-y-1">
      <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E736C]">
        {label}
      </div>
      <div className="text-sm text-[#F1F2EE] font-medium">{value}</div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="border border-dashed border-[#242823] bg-[#0C0D0C] px-4 py-6 text-xs text-[#7D827B] font-mono">
      {message}
    </div>
  );
}
