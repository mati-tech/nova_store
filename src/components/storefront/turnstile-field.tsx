"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type TurnstileOptions = {
  sitekey: string;
  action: string;
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: TurnstileOptions) => string;
      remove: (widgetId: string) => void;
      reset: (widgetId: string) => void;
    };
  }
}

export function TurnstileField({ siteKey }: { siteKey: string }) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [token, setToken] = useState("");

  useEffect(() => {
    if (!scriptReady || !container.current || !window.turnstile || widgetId.current) return;

    widgetId.current = window.turnstile.render(container.current, {
      sitekey: siteKey,
      action: "guest_checkout",
      callback: setToken,
      "expired-callback": () => setToken(""),
      "error-callback": () => setToken(""),
    });

    return () => {
      if (widgetId.current) {
        window.turnstile?.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, [scriptReady, siteKey]);

  return (
    <div className="space-y-2">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
      />
      <div ref={container} />
      <input type="hidden" name="cf-turnstile-response" value={token} readOnly />
      <div className="flex items-center justify-between gap-3"><p className="text-xs text-muted-foreground">Vérification anti-robot sécurisée par Cloudflare.</p><button type="button" className="text-xs underline" onClick={() => { setToken(""); if (widgetId.current) window.turnstile?.reset(widgetId.current); }}>Actualiser</button></div>
    </div>
  );
}
