"use client";
import { motion } from "motion/react";

export type SpringTabOption<T extends string> = {
  id: T;
  label: string;
  icon?: React.ReactNode;
};

export function SpringTabs<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  ariaLabel,
  size = "md",
  className = "",
}: {
  options: SpringTabOption<T>[];
  value: T;
  onChange: (id: T) => void;
  layoutId: string;
  ariaLabel: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const pad = size === "sm" ? "px-3 py-1 text-xs" : "px-4 py-1.5 text-xs sm:text-sm";

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-0.5 rounded-full border border-border bg-surface-muted/70 p-1 ${className}`}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-full font-semibold transition-colors duration-200 ${pad} ${
              active ? "text-on-primary" : "text-text-muted hover:text-text"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-full bg-primary shadow-sm"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {opt.icon}
              <span>{opt.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
