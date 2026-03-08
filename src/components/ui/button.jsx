import * as React from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

const buttonVariants = {
  variant: {
    default:
      "bg-surface-2/70 text-ink-1 border border-white/10 hover:bg-surface-2/85 hover:border-white/20",
    gradient:
      "bg-accent-primary text-[#04120b] border border-black/40 shadow-glowPrimary hover:brightness-110",
    outline:
      "bg-transparent text-ink-1 border border-white/14 hover:bg-white/5 hover:border-accent-secondary/60 hover:shadow-glowSecondary",
    ghost:
      "bg-transparent text-ink-2 border border-transparent hover:border-white/14 hover:text-ink-1 hover:bg-white/5",
    danger:
      "bg-accent-danger text-[#16040a] border border-black/40 hover:brightness-110",
    success:
      "bg-accent-primary text-[#04120b] border border-black/40 shadow-glowPrimary hover:brightness-110"
  },
  size: {
    sm: "h-8 px-3 text-xs gap-1.5",
    md: "h-10 px-4 text-sm gap-2",
    lg: "h-12 px-6 text-base gap-2",
    xl: "h-14 px-8 text-lg gap-2.5",
    icon: "h-10 w-10"
  }
};

const Button = React.forwardRef(({
  className,
  variant = "default",
  size = "md",
  isLoading = false,
  disabled,
  children,
  ...props
}, ref) => {
  return (
    <button
      ref={ref}
      disabled={disabled || isLoading}
      className={cn(
        "inline-flex items-center justify-center font-semibold select-none rounded-[var(--radius-1)] shadow-panel transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50",
        buttonVariants.variant[variant],
        buttonVariants.size[size],
        className
      )}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="ml-2">Loading...</span>
        </>
      ) : (
        children
      )}
    </button>
  );
});

Button.displayName = "Button";

export { Button, buttonVariants };
