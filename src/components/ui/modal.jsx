import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onOpenChange?.(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onMouseDown={() => onOpenChange?.(false)}
      />
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={typeof title === "string" ? title : "Dialog"}
          className={cn(
            "w-full max-w-xl rounded-[14px] border border-white/12 bg-surface-1/95 shadow-modal",
            className
          )}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4 border-b border-white/8 px-5 py-4">
            <div className="min-w-0">
              {title ? <div className="text-base font-semibold text-ink-1">{title}</div> : null}
              {description ? <div className="mt-1 text-sm text-ink-2">{description}</div> : null}
            </div>
            <button
              type="button"
              onClick={() => onOpenChange?.(false)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-white/10 bg-white/3 text-ink-2 transition-colors hover:bg-white/6 hover:text-ink-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="px-5 py-5">{children}</div>
          {footer ? <div className="border-t border-white/8 px-5 py-4">{footer}</div> : null}
        </div>
      </div>
    </div>,
    document.body
  );
}

