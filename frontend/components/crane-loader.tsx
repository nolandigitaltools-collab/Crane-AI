"use client";

import { useEffect, useState } from "react";

export function CraneLoader({ label = "Crested Crane is getting ready…", fullscreen = false, intro = false }: {
  label?: string; fullscreen?: boolean; intro?: boolean;
}) {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!intro) return;
    const fly = window.setTimeout(() => setLeaving(true), 1450);
    const hide = window.setTimeout(() => setVisible(false), 2150);
    return () => { window.clearTimeout(fly); window.clearTimeout(hide); };
  }, [intro]);

  if (!visible) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className={`${fullscreen ? "fixed inset-0 z-[100] min-h-dvh" : "w-full"} grid place-items-center bg-bg/95 backdrop-blur-sm transition-opacity duration-700 ${leaving ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <div className="flex flex-col items-center gap-2 px-5 py-8 text-center">
        <img
          src="/crane-loading.gif"
          alt="Crested Crane mascot walking and taking flight"
          className={`h-28 w-32 object-contain ${leaving ? "-translate-y-16 translate-x-20 scale-50 opacity-0" : "translate-x-0 translate-y-0 opacity-100"} transition-all duration-700 ease-in-out`}
        />
        {!intro && <span className="text-sm font-medium text-muted">{label}</span>}
        <span className="mt-1 text-xs font-semibold tracking-wide text-muted">from TURNELS</span>
      </div>
    </div>
  );
}
