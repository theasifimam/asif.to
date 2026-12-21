"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

const DISMISS_KEY = "asif-pwa-install-dismissed-at";
const DISMISS_DAYS = 30;

function recentlyDismissed() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
    return at > 0 && Date.now() - at < DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

/**
 * Registers the service worker (production only) and, where the browser offers
 * it (Chrome/Edge/Samsung on Android and desktop), shows a small "Install app"
 * card. Dismissing it hides it for 30 days. Nothing shows inside the installed app.
 */
export default function PwaInstall() {
  const [installEvent, setInstallEvent] = useState(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);

  useEffect(() => {
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
    if (standalone) return undefined;

    const onPrompt = (event) => {
      event.preventDefault();
      if (!recentlyDismissed()) setInstallEvent(event);
    };
    const onInstalled = () => setInstallEvent(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!installEvent) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
    setInstallEvent(null);
  };

  const install = async () => {
    installEvent.prompt();
    const choice = await installEvent.userChoice.catch(() => null);
    if (choice?.outcome !== "accepted") dismiss();
    else setInstallEvent(null);
  };

  return (
    <div
      role="dialog"
      aria-label="Install the asif.to app"
      className="fixed inset-x-3 z-120 mx-auto max-w-sm bottom-[calc(max(.5rem,env(safe-area-inset-bottom))+4.25rem)] lg:bottom-6 lg:left-auto lg:right-6 lg:mx-0 flex items-center gap-3 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl p-3 shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-2xl" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-black tracking-tight text-zinc-900 dark:text-white">Get the asif.to app</p>
        <p className="text-[11px] font-medium leading-snug text-zinc-500 dark:text-zinc-400">
          Search jobs and check your applications from your home screen.
        </p>
      </div>
      <button
        type="button"
        onClick={install}
        className="h-9 shrink-0 inline-flex items-center gap-1.5 rounded-full bg-blue-600 hover:bg-blue-500 px-3.5 text-xs font-black text-white active:scale-95 transition-all"
      >
        <Download className="h-3.5 w-3.5" />
        Install
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Not now"
        className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
