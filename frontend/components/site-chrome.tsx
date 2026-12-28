import Link from "next/link";
import { Menu } from "lucide-react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [["/features", "Features"], ["/models", "Models"], ["/pricing", "Pricing"], ["/about", "About"]];

export function SiteNav() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
        <Logo />
        <nav className="ml-8 hidden gap-6 text-sm font-semibold text-muted md:flex">
          {LINKS.map(([h, l]) => <Link key={h} href={h} className="hover:text-ink">{l}</Link>)}
        </nav>
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <Link href="/login" className="hidden px-2 text-sm font-semibold sm:block">Log in</Link>
          <Link href="/signup" className="btn btn-gold !min-h-10 whitespace-nowrap"><span className="sm:hidden">Chat</span><span className="hidden sm:inline">Start chatting</span></Link>
          <details className="relative md:hidden">
            <summary className="icon-btn list-none" aria-label="Menu"><Menu size={20} /></summary>
            <div className="card absolute right-0 top-12 flex w-48 flex-col !p-2">
              {[...LINKS, ["/login", "Log in"]].map(([h, l]) => <a key={h} href={h} className="rounded-lg px-3 py-2.5">{l}</a>)}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div><Logo /><p className="mt-3 text-sm text-muted">Intelligence, made closer. Built in Uganda 🇺🇬</p><p className="mt-2 text-xs font-semibold tracking-wide text-muted">A product of TURNELS</p></div>
        <nav className="flex flex-col gap-2 text-sm"><b>Product</b>{LINKS.slice(0, 3).map(([h, l]) => <Link key={h} href={h} className="text-muted">{l}</Link>)}</nav>
        <nav className="flex flex-col gap-2 text-sm"><b>Company</b>
          {[["/about", "About"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]].map(([h, l]) => <Link key={h} href={h} className="text-muted">{l}</Link>)}</nav>
      </div>
      <div className="border-t border-line px-4 py-4 text-center text-xs text-muted">© {new Date().getFullYear()} TURNELS. All rights reserved.</div>
    </footer>
  );
}
