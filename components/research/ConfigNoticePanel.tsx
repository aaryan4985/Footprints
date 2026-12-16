"use client";

import { KeyRound, Terminal, CheckCircle2, XCircle, ArrowRight } from "lucide-react";
import type { ApiKeyStatus } from "@/types/research";
import { Button } from "@/components/ui/button";

export function ConfigNoticePanel({
  apiKeyStatus,
  linkedinUrl,
  onSwitchToDemo,
  isSwitching,
}: {
  apiKeyStatus: ApiKeyStatus;
  linkedinUrl: string;
  onSwitchToDemo: () => void;
  isSwitching: boolean;
}) {
  const keys = [
    {
      name: "GROQ_API_KEY",
      role: "Structured dossier synthesis (free tier supported via Groq)",
      configured: apiKeyStatus.groqConfigured,
      required: !apiKeyStatus.openaiConfigured,
    },
    {
      name: "OPENAI_API_KEY",
      role: "Alternative LLM synthesis provider (optional if Groq is set)",
      configured: apiKeyStatus.openaiConfigured,
      required: false,
    },
    {
      name: "BRAVE_SEARCH_API_KEY",
      role: "Enhanced web search (free open-source APIs run automatically if omitted)",
      configured: apiKeyStatus.braveConfigured,
      required: false,
    },
    {
      name: "FIRECRAWL_API_KEY",
      role: "JS-rendered public-page extraction (direct public fetch runs if omitted)",
      configured: apiKeyStatus.firecrawlConfigured,
      required: false,
    },
  ];

  return (
    <div className="mx-auto max-w-3xl py-12">
      <div className="border border-[#262A24] bg-[#0F110F]">
        <div className="border-b border-[#222521] bg-[#141714] px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.14em] text-[#C5F82A]">
            <KeyRound className="h-4 w-4" />
            <span>Environment Configuration Required</span>
          </div>
          <span className="font-mono text-[11px] text-[#7D827B]">
            LIVE SEARCH DISABLED
          </span>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <h1 className="font-editorial text-3xl text-[#F1F2EE]">
              Live research APIs are not configured yet.
            </h1>
            <p className="text-sm text-[#9A9E98] leading-relaxed">
              FOOTPRINT never fabricates live web research when API keys are
              absent. Configure the server-side keys below in{" "}
              <code className="font-mono text-xs bg-[#181B18] px-1.5 py-0.5 text-[#E6E8E3]">
                .env.local
              </code>{" "}
              and restart the server to investigate{" "}
              <span className="font-mono text-xs text-[#C5C9C2] break-all">
                {linkedinUrl}
              </span>
              , or launch the sample dossier in Demo Mode.
            </p>
          </div>

          <div className="divide-y divide-[#1E211D] border border-[#222521] bg-[#0B0C0B]">
            {keys.map((k) => (
              <div
                key={k.name}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3"
              >
                <div>
                  <div className="font-mono text-xs text-[#F1F2EE]">{k.name}</div>
                  <div className="text-xs text-[#7D827B]">{k.role}</div>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[11px]">
                  {k.configured ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#C5F82A]" />
                      <span className="text-[#C5F82A]">CONFIGURED</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5 text-amber-400" />
                      <span className="text-amber-300">
                        {k.required ? "MISSING (REQUIRED)" : "MISSING (OPTIONAL)"}
                      </span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#1D201C]">
            <div className="font-mono text-[11px] text-[#7D827B]">
              Keys stay strictly server-side in process.env.
            </div>
            <Button
              type="button"
              onClick={onSwitchToDemo}
              disabled={isSwitching}
              className="uppercase tracking-wider text-xs"
            >
              <Terminal className="h-3.5 w-3.5" />
              <span>
                {isSwitching ? "Loading Demo..." : "Launch Demo Mode (Sample Data)"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
