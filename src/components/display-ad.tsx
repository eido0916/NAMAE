"use client";

import { useEffect, useRef } from "react";
import { EditorialAds } from "./editorial-ads";

const slots = {
  home: "1285768601",
  inline: "3261049462",
  footer: "1094196919",
} as const;

type AdWindow = Window & { adsbygoogle?: { push: (request: object) => unknown } };

export function DisplayAd({ placement, ja }: { placement: keyof typeof slots; ja: boolean }) {
  const unit = useRef<HTMLModElement>(null);
  const production = process.env.NEXT_PUBLIC_SITE_URL === "https://namaeworld.com";
  useEffect(() => {
    const element = unit.current;
    if (!element || element.dataset.adsbygoogleStatus) return;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting) || !element.isConnected || !element.offsetWidth) return;
      observer.disconnect();
      if (element.dataset.adsbygoogleStatus || element.classList.contains("adsbygoogle")) return;
      element.classList.add("adsbygoogle");
      try {
        const client = window as AdWindow;
        (client.adsbygoogle ??= new Array<object>()).push({});
      } catch {
        element.closest("aside")?.setAttribute("hidden", "");
      }
    }, { rootMargin: "280px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  if (!production) return null;
  const label = ja ? "広告" : "Advertisements";
  return (
    <aside className={"display-placement placement-" + placement} aria-label={label}>
      <EditorialAds />
      <span aria-hidden="true">{label}</span>
      <ins ref={unit} className="namae-banner"
        style={{ display: "block", width: "100%", height: "100px" }}
        data-ad-client="ca-pub-1665298088778498" data-ad-slot={slots[placement]} />
    </aside>
  );
}
