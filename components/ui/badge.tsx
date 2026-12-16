import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors",
  {
    variants: {
      variant: {
        default: "border-[#2A2E28] bg-[#141714] text-[#B8BCB5]",
        confirmed:
          "border-[#C5F82A]/40 bg-[#C5F82A]/10 text-[#C5F82A]",
        likely:
          "border-amber-500/35 bg-amber-500/10 text-amber-300",
        unverified:
          "border-[#30342E] bg-[#151714] text-[#7D827B]",
        demo:
          "border-sky-500/35 bg-sky-500/10 text-sky-300",
        error:
          "border-red-500/35 bg-red-500/10 text-red-300",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
