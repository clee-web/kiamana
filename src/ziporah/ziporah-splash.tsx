"use client";

import { useEffect, useState } from "react";

/**
 * Branded campaign splash for Zipporah Wairimu Kamau, MCA Kiamaina Ward.
 * Plays a short loading animation, then calls onDone().
 */
export function ZiporahSplash({
  onDone,
  headline = "Kiamaina Ward Membership Registration",
  subline = "Office of Zipporah Wairimu Kamau, MCA",
  duration = 2600,
  logoUrl,
}: {
  onDone?: () => void;
  headline?: string;
  subline?: string;
  duration?: number;
  logoUrl?: string;
}) {
  const [phase, setPhase] = useState<"play" | "fade" | "done">("play");

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("fade"), duration);
    const t2 = setTimeout(() => {
      setPhase("done");
      onDone?.();
    }, duration + 450);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-950 text-white transition-opacity duration-500 ${
        phase === "fade" ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
      role="status"
      aria-label="Loading Kiamaina Ward membership registration"
    >
      {/* decorative glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl animate-pulse" />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl animate-pulse" style={{ animationDelay: "0.6s" }} />
      </div>

      <div className="relative flex flex-col items-center px-6 text-center">
        {/* Emblem */}
        <div className="relative mb-8">
          <div className="h-28 w-28 rounded-full border-4 border-emerald-400/60 overflow-hidden flex items-center justify-center bg-emerald-900/40">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="Zipporah Wairimu Kamau" className="h-full w-full object-cover" />
            ) : (
              <span className="text-4xl font-bold text-emerald-300">ZW</span>
            )}
          </div>
          {/* orbiting spinner */}
          <div className="absolute inset-0 animate-[spin_2.4s_linear_infinite]">
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 h-3 w-3 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)]" />
          </div>
          <div className="absolute inset-0 animate-[spin_3.6s_linear_infinite_reverse]">
            <div className="absolute top-1/2 -right-1 -translate-y-1/2 h-2 w-2 rounded-full bg-teal-300 shadow-[0_0_10px_rgba(94,234,212,0.9)]" />
          </div>
        </div>

        <p className="text-emerald-300/80 text-xs font-semibold tracking-[0.3em] uppercase mb-2">
          Kiamaina Ward · Bahati Constituency · Nakuru
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold leading-tight max-w-md">
          {headline}
        </h1>
        <p className="mt-2 text-emerald-100/80 text-sm sm:text-base">{subline}</p>

        {/* progress */}
        <div className="mt-10 w-56 sm:w-72">
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full w-full origin-left bg-gradient-to-r from-emerald-400 to-teal-300 animate-[ziporah-progress_2.6s_ease-in-out_forwards]" />
          </div>
          <div className="mt-3 flex items-center justify-center gap-2 text-xs text-emerald-200/70">
            <span className="inline-block h-3 w-3 rounded-full border-2 border-emerald-300/40 border-t-emerald-300 animate-spin" />
            Preparing your registration…
          </div>
        </div>

        <p className="mt-10 text-[11px] text-emerald-200/40">
          Ward Code 0867 · 21 Registration Centres
        </p>
      </div>
    </div>
  );
}
