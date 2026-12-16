"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function Navbar({
  onLaunchDemo,
  isLaunchingDemo,
}: {
  onLaunchDemo?: () => void;
  isLaunchingDemo?: boolean;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#1D201C] bg-[#0A0B0A]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 lg:px-8">
        <Link
          href="/"
          className="group flex items-center gap-3 text-sm font-semibold tracking-[0.18em] text-[#F1F2EE]"
        >
          <span className="inline-flex h-2.5 w-2.5 bg-[#C5F82A] transition-transform duration-200 group-hover:scale-110" />
          <span>FOOTPRINT</span>
        </Link>

        <nav className="flex items-center gap-6 sm:gap-8">
          <a
            href="#how-it-works"
            className="text-xs tracking-wide text-[#898D87] transition-colors hover:text-[#F1F2EE]"
          >
            How it works
          </a>
          <a
            href="#about"
            className="text-xs tracking-wide text-[#898D87] transition-colors hover:text-[#F1F2EE]"
          >
            About
          </a>
          {onLaunchDemo && (
            <button
              type="button"
              onClick={onLaunchDemo}
              disabled={isLaunchingDemo}
              className="hidden sm:inline-flex items-center gap-1.5 border border-[#282C26] bg-[#121412] px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[#C5C9C2] transition-colors hover:border-[#C5F82A]/50 hover:text-[#C5F82A] disabled:opacity-50 cursor-pointer"
            >
              <span>{isLaunchingDemo ? "Loading..." : "Sample Dossier"}</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
