"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface ExpandableSectionProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function ExpandableFinding({
  title,
  subtitle,
  badge,
  defaultOpen = false,
  children,
  className,
}: ExpandableSectionProps) {
  const [open, setOpen] = React.useState(defaultOpen);

  return (
    <div
      className={cn(
        "border border-[#222521] bg-[#101210] transition-colors hover:border-[#2F342D]",
        className
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-start justify-between gap-4 px-4 py-3.5 text-left cursor-pointer"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">{badge}</div>
          <div className="text-sm font-medium text-[#F1F2EE] leading-snug">
            {title}
          </div>
          {subtitle && (
            <div className="font-mono text-[11px] text-[#898D87] truncate">
              {subtitle}
            </div>
          )}
        </div>
        <ChevronDown
          className={cn(
            "mt-1 h-4 w-4 shrink-0 text-[#898D87] transition-transform duration-200",
            open && "rotate-180 text-[#C5F82A]"
          )}
        />
      </button>
      {open && (
        <div className="border-t border-[#1D201C] bg-[#0C0D0C] px-4 py-3.5 text-xs text-[#C5C9C2]">
          {children}
        </div>
      )}
    </div>
  );
}
