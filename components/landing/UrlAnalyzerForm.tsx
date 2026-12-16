"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, AlertCircle, Terminal } from "lucide-react";
import { validateLinkedInUrl } from "@/lib/validation/linkedin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function UrlAnalyzerForm({
  onLaunchDemo,
  isLaunchingDemo,
}: {
  onLaunchDemo: () => void;
  isLaunchingDemo: boolean;
}) {
  const router = useRouter();
  const [url, setUrl] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const check = validateLinkedInUrl(url);
    if (!check.valid || !check.normalizedUrl) {
      setError(check.error ?? "Invalid LinkedIn profile URL.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/analyse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ linkedinUrl: check.normalizedUrl }),
      });

      const data = await response.json();
      if (!response.ok || !data.sessionId) {
        setError(data.error || "Unable to initiate research session.");
        setIsSubmitting(false);
        return;
      }

      router.push(`/research/${data.sessionId}`);
    } catch {
      setError("Network error while initiating analysis. Check server status.");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-2xl">
      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
          <div className="relative flex-1">
            <label htmlFor="linkedin-url" className="sr-only">
              LinkedIn Profile URL
            </label>
            <Input
              id="linkedin-url"
              type="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (error) setError(null);
              }}
              placeholder="https://www.linkedin.com/in/username"
              autoComplete="off"
              spellCheck={false}
              disabled={isSubmitting || isLaunchingDemo}
              aria-invalid={Boolean(error)}
              className="h-12 border-[#2A2E28] bg-[#101210] pr-4 font-mono text-xs sm:text-sm text-[#F1F2EE] placeholder:text-[#5E625D] focus-visible:border-[#C5F82A]"
            />
          </div>

          <Button
            type="submit"
            disabled={isSubmitting || isLaunchingDemo}
            className="h-12 px-6 text-xs uppercase tracking-[0.12em] shrink-0"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Initializing</span>
              </>
            ) : (
              <>
                <span>Analyse Profile</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </Button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 border border-red-900/60 bg-red-950/25 px-3 py-2 text-xs text-red-300"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#898D87]">
        <p className="font-mono text-[11px] tracking-wide text-[#7D827B]">
          Public sources only. Every finding backed by evidence.
        </p>

        <button
          type="button"
          onClick={onLaunchDemo}
          disabled={isLaunchingDemo || isSubmitting}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#B4B9B1] underline decoration-[#3A3F38] underline-offset-4 transition-colors hover:text-[#C5F82A] hover:decoration-[#C5F82A] disabled:opacity-50 cursor-pointer"
        >
          <Terminal className="h-3 w-3 text-[#C5F82A]" />
          <span>
            {isLaunchingDemo ? "Opening Demo Dossier..." : "Inspect Sample Demo Dossier"}
          </span>
        </button>
      </div>
    </div>
  );
}
