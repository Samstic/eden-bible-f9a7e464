import { useEffect, useState, useCallback } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// Module-level singleton so the prompt event captured anywhere is available everywhere.
let cachedPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<(e: BeforeInstallPromptEvent | null) => void>();

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault();
    cachedPrompt = e as BeforeInstallPromptEvent;
    listeners.forEach((cb) => cb(cachedPrompt));
  });
  window.addEventListener("appinstalled", () => {
    cachedPrompt = null;
    listeners.forEach((cb) => cb(null));
  });
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari
    (window.navigator as any).standalone === true
  );
}

export function useInstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(cachedPrompt);
  const [standalone] = useState<boolean>(isStandalone());

  useEffect(() => {
    const cb = (e: BeforeInstallPromptEvent | null) => setDeferred(e);
    listeners.add(cb);
    return () => { listeners.delete(cb); };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferred) return false;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    cachedPrompt = null;
    listeners.forEach((cb) => cb(null));
    return choice.outcome === "accepted";
  }, [deferred]);

  // Available means: we're in a browser (not installed standalone), and either we have a prompt OR we're on iOS
  // where Add-to-Home-Screen is manual. We expose `canPrompt` separately for the explicit Chrome path.
  const isIOS = typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
  const available = !standalone;
  const canPrompt = !!deferred && !standalone;

  return { available, canPrompt, isIOS, promptInstall, standalone };
}
