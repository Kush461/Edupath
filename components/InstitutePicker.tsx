"use client";
import { useEffect, useRef, useState } from "react";
import { Building2, Check, ChevronDown, Plus, Search } from "lucide-react";
import { INDIA_BITS, INDIA_IITS, INDIA_NITS } from "@/lib/institutes";

type Category = "All" | "NITs" | "IITs" | "BITS";

export default function InstitutePicker({
  value,
  onChange,
  extraInstitutes = [],
  allowOther = true,
  otherSelected = false,
  onSelectOther,
  customValue = "",
  onCustomChange,
  darkSurface = false,
}: {
  value: string;
  onChange: (institute: string) => void;
  extraInstitutes?: string[];
  allowOther?: boolean;
  otherSelected?: boolean;
  onSelectOther?: () => void;
  customValue?: string;
  onCustomChange?: (val: string) => void;
  darkSurface?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const [cat, setCat] = useState<Category>("All");
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, []);

  const q = filter.trim().toLowerCase();
  const knownSet = new Set<string>([...INDIA_NITS, ...INDIA_IITS, ...INDIA_BITS]);
  const registeredExtras = Array.from(new Set(extraInstitutes)).filter(
    (x) => x && !knownSet.has(x)
  );

  const filterList = (list: readonly string[]) =>
    q ? list.filter((n) => n.toLowerCase().includes(q)) : [...list];

  const groups: { label: string; items: string[] }[] = [];
  if (cat === "All" || cat === "NITs") {
    const items = filterList(INDIA_NITS);
    if (items.length) groups.push({ label: `NITs (${items.length})`, items });
  }
  if (cat === "All" || cat === "IITs") {
    const items = filterList(INDIA_IITS);
    if (items.length) groups.push({ label: `IITs (${items.length})`, items });
  }
  if (cat === "All" || cat === "BITS") {
    const items = filterList(INDIA_BITS);
    if (items.length) groups.push({ label: `BITS & BIT (${items.length})`, items });
  }
  if (cat === "All" && registeredExtras.length > 0) {
    const items = filterList(registeredExtras);
    if (items.length) groups.push({ label: `Other Registered (${items.length})`, items });
  }

  const displayLabel = otherSelected
    ? customValue.trim() || "Other (Custom College)"
    : value;

  return (
    <div ref={wrapRef} className="relative space-y-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition ${
          darkSurface
            ? "border-white/25 bg-[#001824]/90 text-white hover:border-[#00ed64]"
            : "border-border bg-bg text-text hover:border-primary/50"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          <Building2
            size={15}
            className={darkSurface ? "shrink-0 text-[#00ed64]" : "shrink-0 text-primary"}
          />
          <span className="truncate">{displayLabel}</span>
        </span>
        <ChevronDown
          size={15}
          className={`shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 rounded-2xl border border-border bg-surface p-3 text-text shadow-2xl">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              type="search"
              autoFocus
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search 58+ NITs, IITs, BITS..."
              className="input mt-0 py-2 pl-8 text-xs"
            />
          </div>

          <div className="mt-2 flex flex-wrap gap-1">
            {(["All", "NITs", "IITs", "BITS"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                  cat === c
                    ? "border-primary bg-primary text-on-primary"
                    : "border-border bg-surface-muted text-text-muted hover:text-text"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="mt-2 max-h-60 space-y-2 overflow-y-auto pr-1">
            {groups.length === 0 ? (
              <p className="py-4 text-center text-xs text-text-muted">
                No matching NIT/IIT/BITS found.
              </p>
            ) : (
              groups.map((g) => (
                <div key={g.label}>
                  <p className="px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-text-muted">
                    {g.label}
                  </p>
                  <div className="space-y-0.5">
                    {g.items.map((name) => {
                      const active = !otherSelected && value === name;
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => {
                            onChange(name);
                            setOpen(false);
                            setFilter("");
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                            active
                              ? "bg-primary-soft font-semibold text-primary"
                              : "text-text hover:bg-surface-muted"
                          }`}
                        >
                          <span className="truncate">{name}</span>
                          {active && <Check size={13} className="shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}

            {allowOther && (
              <div className="border-t border-border pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectOther?.();
                    setOpen(false);
                  }}
                  className="flex w-full cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-primary transition hover:bg-primary-soft"
                >
                  <Plus size={14} />
                  <span>Other (Enter custom college / university)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {allowOther && otherSelected && (
        <input
          value={customValue}
          onChange={(e) => onCustomChange?.(e.target.value)}
          placeholder="Enter full college / university name"
          required
          className={
            darkSurface
              ? "w-full rounded-xl border border-white/25 bg-[#001824]/90 px-3 py-2 text-xs text-white placeholder:text-white/55 outline-none focus:border-[#00ed64]"
              : "input mt-0"
          }
        />
      )}
    </div>
  );
}
