/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import icon from "@/app/icon.svg";

export function Logo({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="Crested Crane AI home">
      <img src={icon.src} alt="" width={32} height={32} className="rounded-lg ring-1 ring-line" />
      {!compact && <span className="whitespace-nowrap font-display text-base font-semibold tracking-tight sm:text-lg">Crested Crane AI</span>}
    </Link>
  );
}
