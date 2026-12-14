"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Menu, X } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import LogoutButton from "./LogoutButton";

const enrolledStudentMenu: [string, string][] = [
  ["/profile", "Dashboard"],
  ["/study", "Study Hub"],
  ["/resume", "Resume"],
  ["/career", "Careers"],
  ["/interview", "Interview"],
];

const prospectiveStudentMenu: [string, string][] = [
  ["/admission", "Admissions"],
  ["/profile", "Dashboard"],
  ["/study", "Study Hub"],
  ["/resume", "Resume"],
  ["/career", "Careers"],
  ["/interview", "Interview"],
];

const facultyMenu: [string, string][] = [["/faculty", "Faculty Console"]];

const guestMenu: [string, string][] = [
  ["/admission", "Admissions"],
  ["/login", "Log in"],
];

export default function Nav() {
  const pathname = usePathname();
  const [role, setRole] = useState<string | null>(null);
  const [enrolled, setEnrolled] = useState<boolean>(true);
  const [count, setCount] = useState(0);
  const [hovered, setHovered] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const syncNav = useCallback(async () => {
    try {
      const [profileRes, questionsRes] = await Promise.all([
        fetch("/api/profile", { cache: "no-store" }),
        fetch("/api/questions", { cache: "no-store" }),
      ]);
      const profile = await profileRes.json();
      const questions = await questionsRes.json();
      setRole(profile?.role ?? "guest");
      setEnrolled(profile?.enrolled !== false);
      setCount(Number(questions?.count ?? 0));
    } catch {
      setRole("guest");
    }
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void syncNav();
      setMobileOpen(false);
    });
    const timer = setInterval(() => void syncNav(), 15000);
    const onAuth = () => void syncNav();
    window.addEventListener("edupath:auth-change", onAuth);
    return () => {
      cancelAnimationFrame(id);
      clearInterval(timer);
      window.removeEventListener("edupath:auth-change", onAuth);
    };
  }, [pathname, syncNav]);

  const links = !role
    ? []
    : role === "faculty"
    ? facultyMenu
    : role === "student"
    ? enrolled
      ? enrolledStudentMenu
      : prospectiveStudentMenu
    : guestMenu;

  return (
    <>
      <nav
        aria-label="Primary navigation"
        onMouseLeave={() => setHovered(null)}
        className="hidden items-center gap-1 text-sm font-medium md:flex"
      >
        {links.map(([href, label]) => {
          const active = pathname === href;
          const showBadge =
            count > 0 &&
            ((role === "faculty" && href === "/faculty") ||
              (role !== "faculty" && href === "/admission"));
          return (
            <Link
              key={href}
              href={href}
              onMouseEnter={() => setHovered(href)}
              className={`relative rounded-full px-3.5 py-1.5 transition-colors duration-200 ${
                active ? "text-primary font-semibold" : "text-text-muted hover:text-text"
              }`}
            >
              {hovered === href && !active && (
                <motion.span
                  layoutId="nav-hover"
                  transition={{ type: "spring", stiffness: 450, damping: 35 }}
                  className="absolute inset-0 rounded-full bg-surface-muted/80"
                />
              )}
              {active && (
                <motion.span
                  layoutId="nav-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-full border border-primary/40 bg-primary-soft"
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                {label}
                {showBadge && (
                  <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-danger px-1.5 py-0.2 text-[11px] font-bold text-white">
                    {count}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
        {role && role !== "guest" && (
          <div className="ml-1 border-l border-border pl-2">
            <LogoutButton />
          </div>
        )}
        <div className="ml-1">
          <ThemeToggle />
        </div>
      </nav>

      {/* Mobile controls */}
      <div className="flex items-center gap-2 md:hidden">
        <ThemeToggle />
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="cursor-pointer rounded-full border border-border bg-surface p-2 text-text transition-all duration-200 hover:border-primary/50 active:scale-95"
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: "spring", stiffness: 400, damping: 32 }}
            className="absolute inset-x-0 top-full border-b border-border bg-surface/95 p-4 shadow-lg backdrop-blur-md md:hidden"
          >
            <div className="flex flex-col gap-1.5">
              {links.map(([href, label]) => {
                const active = pathname === href;
                const showBadge =
                  count > 0 &&
                  ((role === "faculty" && href === "/faculty") ||
                    (role !== "faculty" && href === "/admission"));
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                      active
                        ? "border border-primary/40 bg-primary-soft text-primary"
                        : "text-text hover:bg-surface-muted"
                    }`}
                  >
                    <span>{label}</span>
                    {showBadge && (
                      <span className="rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-white">
                        {count}
                      </span>
                    )}
                  </Link>
                );
              })}
              {role && role !== "guest" && (
                <div className="mt-2 border-t border-border pt-2">
                  <LogoutButton fullWidth />
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
