"use client";

import * as React from "react";
import { UserCheck, ArrowRight, AlertTriangle } from "lucide-react";
import type { ProfileIdentity } from "@/types/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ManualIdentityForm({
  initialIdentity,
  linkedinUrl,
  onSubmit,
  isSubmitting,
}: {
  initialIdentity?: ProfileIdentity;
  linkedinUrl: string;
  onSubmit: (payload: {
    fullName: string;
    headline: string;
    currentEmployer: string;
    location: string;
    education: string[];
    previousEmployers: string[];
    skills: string[];
    knownProjects: string[];
  }) => Promise<void>;
  isSubmitting: boolean;
}) {
  const [fullName, setFullName] = React.useState(initialIdentity?.fullName || "");
  const [headline, setHeadline] = React.useState(initialIdentity?.headline || "");
  const [currentEmployer, setCurrentEmployer] = React.useState(
    initialIdentity?.currentEmployer || ""
  );
  const [location, setLocation] = React.useState(initialIdentity?.location || "");
  const [education, setEducation] = React.useState(
    initialIdentity?.education.join(", ") || ""
  );
  const [previousEmployers, setPreviousEmployers] = React.useState(
    initialIdentity?.previousEmployers.join(", ") || ""
  );
  const [skills, setSkills] = React.useState(
    initialIdentity?.skills.join(", ") || ""
  );
  const [knownProjects, setKnownProjects] = React.useState(
    initialIdentity?.knownProjects.join(", ") || ""
  );
  const [error, setError] = React.useState<string | null>(null);

  const splitCsv = (val: string) =>
    val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || fullName.trim().length < 2) {
      setError("Full name is required to disambiguate web search results.");
      return;
    }
    setError(null);
    await onSubmit({
      fullName: fullName.trim(),
      headline: headline.trim(),
      currentEmployer: currentEmployer.trim(),
      location: location.trim(),
      education: splitCsv(education),
      previousEmployers: splitCsv(previousEmployers),
      skills: splitCsv(skills),
      knownProjects: splitCsv(knownProjects),
    });
  }

  return (
    <div className="mx-auto max-w-3xl py-10">
      <div className="border border-[#262A24] bg-[#0F110F]">
        <div className="border-b border-[#222521] bg-[#141714] px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.14em] text-[#C5F82A]">
            <UserCheck className="h-4 w-4" />
            <span>Step 01 // Manual Identity Verification</span>
          </div>
          <span className="font-mono text-[11px] text-[#898D87]">
            PUBLIC SCRAPE RESTRICTED
          </span>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3 border border-amber-500/30 bg-amber-500/5 p-3.5 text-xs text-amber-200/90">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
            <div className="space-y-1">
              <p className="font-medium">
                LinkedIn restricted automated extraction for{" "}
                <span className="font-mono break-all">{linkedinUrl}</span>.
              </p>
              <p className="text-amber-200/70">
                Confirm the subject&apos;s public professional context below so
                FOOTPRINT can run accurate, non-ambiguous web discovery without
                bypassing LinkedIn access controls.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-mono text-[11px] uppercase tracking-wider text-[#B8BCB5]">
                Full Name *
              </label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Jordan Patel"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-[11px] uppercase tracking-wider text-[#B8BCB5]">
                Current Employer
              </label>
              <Input
                value={currentEmployer}
                onChange={(e) => setCurrentEmployer(e.target.value)}
                placeholder="e.g. Stripe"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="font-mono text-[11px] uppercase tracking-wider text-[#B8BCB5]">
                Professional Headline / Role
              </label>
              <Input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Staff Infrastructure Engineer"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-[11px] uppercase tracking-wider text-[#B8BCB5]">
                Broad City / Region
              </label>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. London, UK"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-[11px] uppercase tracking-wider text-[#B8BCB5]">
                Education (comma-separated)
              </label>
              <Input
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                placeholder="e.g. Imperial College London"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-[11px] uppercase tracking-wider text-[#B8BCB5]">
                Previous Employers (comma-separated)
              </label>
              <Input
                value={previousEmployers}
                onChange={(e) => setPreviousEmployers(e.target.value)}
                placeholder="e.g. Monzo, ThoughtWorks"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-[11px] uppercase tracking-wider text-[#B8BCB5]">
                Known Public Projects (comma-separated)
              </label>
              <Input
                value={knownProjects}
                onChange={(e) => setKnownProjects(e.target.value)}
                placeholder="e.g. OpenTelemetry, RaftLite"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="font-mono text-[11px] uppercase tracking-wider text-[#B8BCB5]">
                Core Domains / Skills (comma-separated)
              </label>
              <Input
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="e.g. Distributed Systems, Go, Kubernetes"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-300 font-mono">{error}</p>
          )}

          <div className="flex justify-end pt-2 border-t border-[#1D201C]">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="uppercase tracking-wider text-xs"
            >
              <span>
                {isSubmitting ? "Starting Discovery..." : "Begin Web Discovery"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
