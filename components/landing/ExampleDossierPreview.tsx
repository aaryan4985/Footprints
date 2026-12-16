"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, CheckCircle2, HelpCircle, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DEMO_IDENTITY, DEMO_EVIDENCE } from "@/lib/demo/sample-dossier";

export function ExampleDossierPreview({
  onLaunchDemo,
  isLaunchingDemo,
}: {
  onLaunchDemo: () => void;
  isLaunchingDemo: boolean;
}) {
  const previewRows = DEMO_EVIDENCE.slice(0, 4);

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Sample dossier preview"
      className="mt-20 border border-[#222521] bg-[#0D0F0D]"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#222521] px-5 py-3.5 bg-[#111311]">
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 bg-[#C5F82A]" />
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#B8BCB5]">
            DOSSIER SPECIMEN // SAMPLE OUTPUT
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="demo">SAMPLE DATA</Badge>
          <button
            type="button"
            onClick={onLaunchDemo}
            disabled={isLaunchingDemo}
            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#C5F82A] hover:underline underline-offset-4 cursor-pointer disabled:opacity-50"
          >
            <span>Open full specimen</span>
            <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left editorial summary column */}
        <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#222521] p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6E736C]">
              SUBJECT IDENTITY // 01
            </div>
            <div>
              <h2 className="font-editorial text-3xl text-[#F1F2EE] tracking-tight">
                {DEMO_IDENTITY.fullName}
              </h2>
              <p className="mt-1 text-xs text-[#A5A9A2] leading-relaxed">
                {DEMO_IDENTITY.headline}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-4 pt-3 border-t border-[#1D201C] text-xs">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#6E736C]">
                  Employer
                </dt>
                <dd className="mt-1 text-[#E6E8E3]">{DEMO_IDENTITY.currentEmployer}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#6E736C]">
                  Region
                </dt>
                <dd className="mt-1 text-[#E6E8E3]">Zurich, CH</dd>
              </div>
            </dl>
          </div>

          <div className="border-t border-[#1D201C] pt-4 space-y-2">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6E736C]">
              RESOLUTION RULE
            </div>
            <p className="text-xs text-[#898D87] leading-relaxed">
              Matches are never attributed by name alone. Independent signals—employer,
              alma mater, technical domain, or cross-linked domains—determine confidence.
            </p>
          </div>
        </div>

        {/* Right evidence verification ledger */}
        <div className="lg:col-span-7 divide-y divide-[#1C1F1B]">
          {previewRows.map((item) => (
            <div
              key={item.id}
              className="px-6 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-[#121412] transition-colors"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#6E736C]">
                    {item.sourceDomain}
                  </span>
                  <span className="text-[#323730]">•</span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#898D87]">
                    {item.category.replace("_", " ")}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-medium text-[#F1F2EE] truncate">
                  {item.title}
                </p>
                <p className="text-xs text-[#898D87] line-clamp-2 leading-relaxed">
                  {item.evidenceReasoning}
                </p>
              </div>

              <div className="shrink-0 pt-0.5">
                {item.confidence === "CONFIRMED" && (
                  <Badge variant="confirmed">
                    <CheckCircle2 className="h-3 w-3" />
                    CONFIRMED
                  </Badge>
                )}
                {item.confidence === "LIKELY" && (
                  <Badge variant="likely">
                    <HelpCircle className="h-3 w-3" />
                    LIKELY
                  </Badge>
                )}
                {item.confidence === "UNVERIFIED" && (
                  <Badge variant="unverified">
                    <ShieldAlert className="h-3 w-3" />
                    UNVERIFIED
                  </Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
