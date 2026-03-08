import React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }) {
  return (
    <div
      className={cn(
        "rounded-[14px] border border-white/10 bg-surface-1/80 shadow-panel",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }) {
  return <div className={cn("px-5 pt-5", className)} {...props} />;
}

export function CardTitle({ className, ...props }) {
  return <div className={cn("text-sm font-semibold text-ink-1", className)} {...props} />;
}

export function CardDescription({ className, ...props }) {
  return <div className={cn("mt-1 text-sm text-ink-2", className)} {...props} />;
}

export function CardContent({ className, ...props }) {
  return <div className={cn("px-5 pb-5", className)} {...props} />;
}

