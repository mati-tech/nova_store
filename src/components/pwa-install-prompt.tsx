"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

export function PwaInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const onBeforeInstallPrompt = (event: BeforeInstallPromptEvent) => {
      event.preventDefault();
      setPromptEvent(event);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
  }, []);

  if (!promptEvent || dismissed) return null;

  const install = async () => {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === "accepted") setPromptEvent(null);
  };

  return (
    <aside
      className="fixed bottom-4 left-4 right-4 z-50 flex items-center justify-between gap-3 rounded-xl border bg-card p-3 shadow-lg sm:left-auto sm:right-4 sm:max-w-sm"
      aria-label="Installation de l'application"
    >
      <div>
        <p className="text-sm font-semibold">Installer Nova Market</p>
        <p className="text-xs text-muted-foreground">Accès rapide depuis votre écran d&apos;accueil</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          className="rounded-md px-2 py-1 text-sm text-muted-foreground"
          onClick={() => setDismissed(true)}
        >
          Plus tard
        </button>
        <button
          type="button"
          className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
          onClick={install}
        >
          Installer
        </button>
      </div>
    </aside>
  );
}
