"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Navbar } from "@/components/landing/Navbar";
import { UrlAnalyzerForm } from "@/components/landing/UrlAnalyzerForm";
import { ExampleDossierPreview } from "@/components/landing/ExampleDossierPreview";
import { MethodologySection } from "@/components/landing/MethodologySection";

export default function HomePage() {
  const router = useRouter();
  const [isLaunchingDemo, setIsLaunchingDemo] = React.useState(false);

  async function handleLaunchDemo() {
    setIsLaunchingDemo(true);
    try {
      const res = await fetch("/api/analyse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      });
      const data = await res.json();
      if (data.sessionId) {
        router.push(`/research/${data.sessionId}`);
        return;
      }
    } catch {
      // Fallback to direct demo id route
    }
    router.push("/research/demo-sample");
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0B0A]">
      <Navbar
        onLaunchDemo={handleLaunchDemo}
        isLaunchingDemo={isLaunchingDemo}
      />

      <main className="flex-1 editorial-grid-bg">
        <div className="mx-auto max-w-6xl px-6 lg:px-8 pt-16 sm:pt-24">
          {/* Asymmetric Editorial Hero */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end"
          >
            <div className="lg:col-span-9 space-y-7">
              <div className="inline-flex items-center gap-3 border border-[#242823] bg-[#101210] px-3 py-1">
                <span className="h-1.5 w-1.5 bg-[#C5F82A]" />
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#B8BCB5]">
                  PUBLIC WEB INTELLIGENCE / 001
                </span>
              </div>

              <h1 className="text-5xl sm:text-6xl lg:text-[4.5rem] font-medium tracking-[-0.03em] leading-[0.98] text-[#F1F2EE]">
                One profile.
                <br />
                <span className="font-editorial italic font-normal text-[#C5F82A]">
                  The rest of the internet.
                </span>
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-[#9A9E98] leading-relaxed">
                Discover the professional footprint behind a LinkedIn profile.
                Search, connect and verify publicly available information across
                the web.
              </p>

              <div className="pt-2">
                <UrlAnalyzerForm
                  onLaunchDemo={handleLaunchDemo}
                  isLaunchingDemo={isLaunchingDemo}
                />
              </div>
            </div>

            <div className="lg:col-span-3 hidden lg:block border-l border-[#222521] pl-6 pb-2 space-y-5">
              <div className="space-y-1">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6E736C]">
                  VECTORS QUERIED
                </div>
                <div className="font-mono text-sm text-[#E5E7E2]">
                  06 Discovery Channels
                </div>
              </div>
              <div className="space-y-1">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6E736C]">
                  ATTRIBUTION STANDARD
                </div>
                <div className="font-mono text-sm text-[#E5E7E2]">
                  Confirmed / Likely / Unverified
                </div>
              </div>
              <div className="space-y-1">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6E736C]">
                  SESSION RETENTION
                </div>
                <div className="font-mono text-sm text-[#C5F82A]">
                  Ephemeral Memory Only
                </div>
              </div>
            </div>
          </motion.section>

          <ExampleDossierPreview
            onLaunchDemo={handleLaunchDemo}
            isLaunchingDemo={isLaunchingDemo}
          />

          <MethodologySection />
        </div>
      </main>

      <footer className="border-t border-[#1D201C] bg-[#090A09]">
        <div className="mx-auto max-w-6xl px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6E736C]">
          <div className="font-mono tracking-wider">
            FOOTPRINT // DIGITAL FOOTPRINT INTELLIGENCE
          </div>
          <div className="font-mono text-[11px]">
            No database • Public web sources only • Evidence-linked synthesis
          </div>
        </div>
      </footer>
    </div>
  );
}
