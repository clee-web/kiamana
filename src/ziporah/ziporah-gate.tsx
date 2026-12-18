"use client";

import { useState, ReactNode } from "react";
import { ZiporahSplash } from "./ziporah-splash";

/**
 * Shows the Zipporah Wairimu Kamau campaign splash, then reveals children.
 * Plays on every visit to the public registration page.
 */
export function ZiporahGate({ children, logoUrl }: { children: ReactNode; logoUrl?: string }) {
  const [ready, setReady] = useState(false);

  return (
    <>
      {!ready && <ZiporahSplash onDone={() => setReady(true)} logoUrl={logoUrl} />}
      <div className={ready ? "opacity-100 transition-opacity duration-500" : "opacity-0"}>
        {children}
      </div>
    </>
  );
}
