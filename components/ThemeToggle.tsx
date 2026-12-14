"use client";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Moon, Sun, Monitor } from "lucide-react";

type ThemeOption = "light" | "dark" | "system";
const order: ThemeOption[] = ["light", "dark", "system"];

export default function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  function cycleTheme(e: React.MouseEvent<HTMLButtonElement>) {
    const current = (theme as ThemeOption) ?? "system";
    const next = order[(order.indexOf(current) + 1) % order.length];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const apply = () => setTheme(next);

    if (
      !reducedMotion &&
      typeof document !== "undefined" &&
      "startViewTransition" in document
    ) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = (
        document as Document & {
          startViewTransition: (cb: () => void) => { ready: Promise<void> };
        }
      ).startViewTransition(apply);

      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 420,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      });
    } else {
      apply();
    }
  }

  const currentTheme = mounted ? (theme as ThemeOption) ?? "system" : "system";
  const label =
    currentTheme === "system"
      ? `System (${resolvedTheme === "dark" ? "Dark" : "Light"})`
      : currentTheme === "dark"
      ? "Dark"
      : "Light";

  return (
    <button
      type="button"
      onClick={cycleTheme}
      aria-label={`Theme: ${label}. Click to switch theme`}
      title={`Theme: ${label} (click to switch)`}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-muted transition hover:border-primary/50 hover:text-text"
    >
      {!mounted ? (
        <Monitor size={15} className="text-primary" />
      ) : currentTheme === "dark" ? (
        <Moon size={15} className="text-primary" />
      ) : currentTheme === "light" ? (
        <Sun size={15} className="text-primary" />
      ) : (
        <Monitor size={15} className="text-primary" />
      )}
      <span className="hidden sm:inline">{mounted ? label.split(" ")[0] : "Theme"}</span>
    </button>
  );
}
