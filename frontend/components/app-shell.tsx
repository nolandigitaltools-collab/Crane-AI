"use client";
import { BookOpen, Briefcase, CreditCard, FlaskConical, History, Languages, LogOut, Menu, Plus, Search,
  Settings, Shield, SquarePen, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, ApiError, Conversation, Me } from "@/lib/api";
import { AppContext } from "./app-context";
import { Logo } from "./logo";
import { CraneLoader } from "./crane-loader";
import { ThemeToggle } from "./theme-toggle";

const NAV = [
  ["/app/research", "Research", FlaskConical], ["/app/study", "Study", BookOpen],
  ["/app/business", "Business", Briefcase], ["/app/translate", "Translate", Languages],
  ["/app/history", "History", History], ["/app/usage", "Usage", CreditCard], ["/app/settings", "Settings", Settings],
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [me, setMe] = useState<Me | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [user, list] = await Promise.all([
        api<Me>("/me"), api<Conversation[]>(`/conversations?q=${encodeURIComponent(query)}`)]);
      setMe(user); setConversations(list); setError("");
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        await api("/auth/logout", "POST").catch(() => {});
        location.href = "/login";
      } else setError((e as Error).message);
    }
  }, [query]);

  useEffect(() => { const t = setTimeout(refresh, 200); return () => clearTimeout(t); }, [refresh]);
  useEffect(() => setOpen(false), [path]);

  if (!me) return <CraneLoader fullscreen label={error || "Loading your Crested Crane AI workspace…"} />;

  async function logout() {
    await api("/auth/logout", "POST");
    location.href = "/";
  }
  const item = "flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 text-sm hover:bg-ink/5";

  return (
    <AppContext.Provider value={{ me, conversations, refresh }}>
      <div className="flex h-dvh overflow-hidden overscroll-none [-webkit-tap-highlight-color:transparent]">
        {open && <button className="fixed inset-0 z-30 bg-black/60 md:hidden" aria-label="Close menu" onClick={() => setOpen(false)} />}
        <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-line bg-surface p-3 transition-transform md:static md:visible md:translate-x-0 ${open ? "translate-x-0" : "invisible -translate-x-full"}`}>
          <div className="flex items-center justify-between">
            <Logo href="/app" />
            <button className="icon-btn md:hidden" aria-label="Close menu" onClick={() => setOpen(false)}><X size={18} /></button>
          </div>
          <Link href="/app" className="btn btn-gold mt-3"><Plus size={17} />New chat</Link>
          <label className="relative mt-3 block">
            <Search size={15} className="absolute left-3 top-3.5 text-muted" />
            <input className="input !pl-9 text-sm" placeholder="Search conversations" aria-label="Search conversations"
              value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <div className="mt-2 min-h-0 flex-1 overflow-y-auto">
            <div className="px-2.5 py-1 text-xs font-bold text-muted">Recent</div>
            {conversations.length === 0 && <p className="px-2.5 text-sm text-muted">{query ? "No matches" : "No chats yet"}</p>}
            {conversations.slice(0, 30).map((c) => (
              <Link key={c.id} href={`/app/chat/${c.id}`}
                className={`${item} ${path.endsWith(c.id) ? "bg-ink/10" : ""}`}><span className="truncate">{c.title}</span></Link>
            ))}
          </div>
          <nav className="grid grid-cols-2 border-t border-line pt-2">
            {NAV.map(([href, label, Icon]) => (
              <Link key={href} href={href} className={`${item} ${path === href ? "text-accent" : ""}`}><Icon size={16} />{label}</Link>
            ))}
            {me.role === "admin" && <Link href="/admin" className={item}><Shield size={16} />Admin</Link>}
          </nav>
          <Link href="/app/billing" className="mt-2 rounded-xl border border-line p-3 text-sm hover:border-gold">
            <div className="flex justify-between font-bold"><span>{me.credits.toLocaleString()} credits</span><span className="text-accent">{me.plan.name}</span></div>
            {me.low_credits && <div className="mt-1 text-xs text-danger">Running low. View plans.</div>}
          </Link>
          <div className="mt-2 flex items-center gap-2">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-crane font-bold text-white">{me.name[0]?.toUpperCase()}</div>
            <div className="min-w-0 flex-1 text-sm"><div className="truncate font-bold">{me.name}</div><div className="truncate text-xs text-muted">{me.email}</div></div>
            <ThemeToggle />
            <button className="icon-btn" aria-label="Sign out" onClick={logout}><LogOut size={17} /></button>
          </div>
        </aside>
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2 p-2 pt-[max(.5rem,env(safe-area-inset-top))] md:hidden">
            <button className="icon-btn" aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={20} /></button>
            <span className="min-w-0 flex-1 truncate text-center font-display text-base font-semibold">Crested Crane AI</span>
            <Link href="/app" className="icon-btn" aria-label="New chat"><SquarePen size={20} /></Link>
          </div>
          {children}
        </main>
      </div>
    </AppContext.Provider>
  );
}
