"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type Mode = "android" | "ios" | "inapp";

const DISMISS_KEY = "hc_install_dismissed";
const HIDE_DAYS = 7;

export default function InstallPrompt() {
  const pathname = usePathname();
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);

  useEffect(() => {
    // Offline support: register the service worker on every page.
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    // Already installed / opened from the home screen: nothing to show.
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) return;

    // Respect "Not now" for a week.
    try {
      const t = Number(localStorage.getItem(DISMISS_KEY) || 0);
      if (t && Date.now() - t < HIDE_DAYS * 86400000) return;
    } catch {}

    const ua = navigator.userAgent;
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const inApp =
      /FBAN|FBAV|Instagram|Line\/|MicroMessenger|WhatsApp|Snapchat|TikTok|musical_ly/i.test(ua) ||
      /; wv\)/.test(ua);

    if (inApp) {
      setMode("inapp");
      return;
    }
    if (isIOS) {
      setMode("ios");
      return;
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as InstallEvent);
      setMode("android");
    };
    const onInstalled = () => {
      setMode(null);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  function dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
    setMode(null);
  }

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice.catch(() => null);
    setDeferred(null);
    setMode(null);
  }

  // Only on the home page, so dashboards and forms are never interrupted.
  if (pathname !== "/" || !mode) return null;

  return (
    <div className="hc-install" role="dialog" aria-label="Install House Connect">
      <img src="/icons/icon-192.png" alt="" width={44} height={44} />
      <div className="hc-install-txt">
        <strong>Install House Connect</strong>
        {mode === "android" && <span>Add it to your home screen for quick access.</span>}
        {mode === "ios" && (
          <span>Tap the Share button, then “Add to Home Screen”.</span>
        )}
        {mode === "inapp" && (
          <span>Open this page in Chrome or Safari (use the ⋮ or Share menu), then install.</span>
        )}
      </div>
      {mode === "android" && (
        <button type="button" className="hc-install-go" onClick={install}>
          Install
        </button>
      )}
      <button type="button" className="hc-install-x" onClick={dismiss} aria-label="Not now">
        ✕
      </button>
    </div>
  );
}
