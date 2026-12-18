"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ZiporahSplash } from "./ziporah-splash";

/**
 * Full-screen campaign splash shown when the application opens.
 * Automatically routes to the dashboard (signed-in staff) or the
 * public registration page (visitors) once the animation completes.
 */
export function ZiporahEntry({ target, logoUrl }: { target: string; logoUrl?: string }) {
  const router = useRouter();

  useEffect(() => {
    // prefetch target while splash plays
    router.prefetch(target);
  }, [router, target]);

  return <ZiporahSplash onDone={() => router.replace(target)} logoUrl={logoUrl} />;
}
