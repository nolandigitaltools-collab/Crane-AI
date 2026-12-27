"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, Me } from "@/lib/api";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

const TABS = ["", "users", "models", "providers", "subscriptions", "payments", "analytics", "settings"];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [ok, setOk] = useState(false);
  const base = path === "/parliament" || path.startsWith("/parliament/") ? "/parliament" : "/admin";

  useEffect(() => {
    api<Me>("/me").then((m) => (m.role === "admin" ? setOk(true) : router.replace("/app")))
      .catch(() => router.replace("/login"));
  }, [router]);

  if (!ok) return <div className="grid h-dvh place-items-center text-muted">Checking access…</div>;

  return (
    <div className="flex h-dvh flex-col">
      <header className="border-b border-line">
        <div className="flex items-center gap-3 p-3">
          <Logo href="/app" />
          <span className="text-sm font-bold text-accent">Parliament</span>
          <Link href="/app" className="ml-auto text-sm text-muted">Back to app</Link>
          <ThemeToggle />
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3">
          {TABS.map((t) => {
            const href = t ? `${base}/${t}` : base;
            return <Link key={t} href={href}
              className={`whitespace-nowrap border-b-2 px-3 py-2 text-sm font-bold capitalize ${path === href ? "border-gold" : "border-transparent text-muted"}`}>{t || "Overview"}</Link>;
          })}
        </nav>
      </header>
      {children}
    </div>
  );
}
