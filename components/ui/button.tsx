import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-xs font-medium tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C5F82A] disabled:pointer-events-none disabled:opacity-40 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#C5F82A] text-[#0A0B0A] hover:bg-[#D5FF52] font-semibold",
        secondary:
          "bg-[#161915] text-[#F1F2EE] border border-[#282C26] hover:border-[#41473E] hover:bg-[#1C201B]",
        outline:
          "border border-[#282C26] bg-transparent text-[#F1F2EE] hover:border-[#C5F82A]/60 hover:text-[#C5F82A]",
        ghost:
          "bg-transparent text-[#898D87] hover:text-[#F1F2EE] hover:bg-[#161915]",
        danger:
          "border border-red-900/60 bg-red-950/30 text-red-300 hover:bg-red-950/50",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 px-3 text-[11px]",
        lg: "h-12 px-6 text-sm",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
