"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";

export default function LogoutButton({ fullWidth = false }: { fullWidth?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    if (busy) return;
    setBusy(true);
    try {
      await fetch("/api/login", { method: "DELETE", cache: "no-store" });
      window.dispatchEvent(new Event("edupath:auth-change"));
      router.push("/login");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={logout}
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-text-muted transition-all duration-200 hover:border-danger/50 hover:bg-danger/10 hover:text-danger active:scale-[0.97] disabled:opacity-55 ${
        fullWidth ? "w-full py-2.5 text-sm" : ""
      }`}
    >
      <LogOut size={14} />
      <span>{busy ? "Logging out..." : "Log out"}</span>
    </button>
  );
}
