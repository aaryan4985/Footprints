"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  CircleDashed,
  Loader2,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";
import type { RawSearchResult } from "@/types/evidence";
import type { ProfileIdentity } from "@/types/profile";
import type { ResearchStepKey, ResearchStepStatus } from "@/types/research";
import { Badge } from "@/components/ui/badge";

export interface ProgressStepItem {
  key: ResearchStepKey;
  label: string;
  status: ResearchStepStatus;
  detail?: string;
}

export function InvestigationProgress({
  steps,
  identity,
  discoveredLeads,
  warnings,
  isDemo,
}: {
  steps: ProgressStepItem[];
  identity?: ProfileIdentity;
  discoveredLeads: RawSearchResult[];
  warnings: string[];
  isDemo: boolean;
}) {
  const completedCount = steps.filter(
    (s) => s.status === "completed" || s.status === "warning"
  ).length;

  return (
    <div className="mx-auto max-w-6xl py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#222521] pb-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 bg-[#C5F82A] animate-pulse" />
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#C5F82A]">
              ACTIVE INVESTIGATION // {completedCount} OF {steps.length} PHASES
            </span>
            {isDemo && <Badge variant="demo">DEMO MODE — SAMPLE DATA</Badge>}
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#F1F2EE]">
            {identity?.fullName
              ? `Mapping public footprint for ${identity.fullName}`
              : "Executing open-web discovery"}
          </h1>
          {identity?.headline && (
            <p className="text-xs sm:text-sm text-[#898D87]">
              {identity.headline}
              {identity.currentEmployer ? ` • ${identity.currentEmployer}` : ""}
            </p>
          )}
        </div>

        <div className="font-mono text-xs text-[#898D87]">
          {discoveredLeads.length} unique candidate sources collected
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="border border-amber-500/30 bg-amber-500/5 px-4 py-3 space-y-1">
          {warnings.map((w, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 text-xs text-amber-200/90"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-300" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Stepper */}
        <div className="lg:col-span-5 border border-[#222521] bg-[#0D0F0D] divide-y divide-[#1C1F1B]">
          <div className="px-4 py-3 bg-[#121412] font-mono text-[10px] uppercase tracking-[0.16em] text-[#898D87]">
            PIPELINE EXECUTION LEDGER
          </div>
          {steps.map((step, idx) => (
            <div
              key={step.key}
              className="flex items-start justify-between gap-3 px-4 py-3.5"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="mt-0.5 shrink-0">
                  {step.status === "completed" && (
                    <CheckCircle2 className="h-4 w-4 text-[#C5F82A]" />
                  )}
                  {step.status === "running" && (
                    <Loader2 className="h-4 w-4 text-[#C5F82A] animate-spin" />
                  )}
                  {step.status === "warning" && (
                    <AlertTriangle className="h-4 w-4 text-amber-300" />
                  )}
                  {step.status === "failed" && (
                    <AlertTriangle className="h-4 w-4 text-red-400" />
                  )}
                  {(step.status === "pending" || step.status === "skipped") && (
                    <CircleDashed className="h-4 w-4 text-[#434841]" />
                  )}
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-xs font-medium ${
                      step.status === "running"
                        ? "text-[#C5F82A]"
                        : step.status === "completed"
                        ? "text-[#F1F2EE]"
                        : "text-[#898D87]"
                    }`}
                  >
                    {step.label}
                  </div>
                  {step.detail && (
                    <div className="mt-0.5 font-mono text-[10px] text-[#6E736C] truncate">
                      {step.detail}
                    </div>
                  )}
                </div>
              </div>
              <span className="font-mono text-[10px] text-[#5E625D] shrink-0">
                {String(idx + 1).padStart(2, "0")}
              </span>
            </div>
          ))}
        </div>

        {/* Right Live Progressive Feed */}
        <div className="lg:col-span-7 border border-[#222521] bg-[#0D0F0D] flex flex-col">
          <div className="px-4 py-3 bg-[#121412] border-b border-[#1C1F1B] flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#898D87]">
              PROGRESSIVE DISCOVERY STREAM
            </span>
            <span className="font-mono text-[10px] text-[#C5F82A]">
              DEDUPLICATED LEADS
            </span>
          </div>

          <div className="flex-1 divide-y divide-[#1A1D19] max-h-[540px] overflow-y-auto">
            {discoveredLeads.length === 0 ? (
              <div className="p-8 text-center font-mono text-xs text-[#6E736C]">
                Awaiting search vector responses…
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {discoveredLeads.map((lead) => (
                  <motion.div
                    key={lead.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="px-4 py-3.5 hover:bg-[#121412] transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#C5F82A]">
                        {lead.sourceDomain} • {lead.category.replace("_", " ")}
                      </span>
                      <a
                        href={lead.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#6E736C] hover:text-[#F1F2EE]"
                        aria-label={`Open ${lead.title}`}
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                    <div className="text-xs font-medium text-[#F1F2EE]">
                      {lead.title}
                    </div>
                    {lead.snippet && (
                      <p className="text-[11px] text-[#898D87] line-clamp-2">
                        {lead.snippet}
                      </p>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
