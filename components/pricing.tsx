"use client";

import { useEffect, useState } from "react";
import type { Tier, Billing, Currency } from "@/content/packages";
import { site } from "@/content/site";
import { track } from "@/lib/analytics";
import { demoWhatsAppNumber } from "@/lib/whatsapp";
import { Arrow } from "./ui";

const pricing = site.pricing;

export function Pricing({ whatsapp, packages }: { whatsapp: string; packages: Tier[] }) {
  const [currency, setCurrency] = useState<Currency>("NPR");
  const [billing, setBilling] = useState<Billing>("monthly");
  const [requirements, setRequirements] = useState("");
  const engagement = billing === "monthly" ? pricing.monthly : pricing.project;

  useEffect(() => {
    try {
      const saved = localStorage.getItem("fullframe-currency");
      if (saved === "NPR" || saved === "USD") setCurrency(saved);
    } catch { /* Storage is optional. */ }
  }, []);

  function changeCurrency(value: Currency) {
    setCurrency(value);
    try { localStorage.setItem("fullframe-currency", value); } catch { /* Storage is optional. */ }
  }

  return <>
    <div className="pricing-controls">
      <div className="segmented" role="group" aria-label={pricing.billing}>
        <button type="button" onClick={() => setBilling("monthly")} aria-pressed={billing === "monthly"}>{pricing.monthly}</button>
        <button type="button" onClick={() => setBilling("project")} aria-pressed={billing === "project"}>{pricing.project}</button>
      </div>
      <div className="segmented mono" role="group" aria-label={pricing.currency}>
        {(["NPR", "USD"] as const).map((item) => <button type="button" key={item} onClick={() => changeCurrency(item)} aria-pressed={currency === item}>{item}</button>)}
      </div>
    </div>
    <div className="studio-packages-brief">
      <label htmlFor="package-requirements">What do you need? <span>(optional)</span></label>
      <textarea id="package-requirements" rows={3} maxLength={1200} value={requirements}
        placeholder="Tell us what you’re making and when you need it."
        onChange={event => setRequirements(event.target.value)} />
      {whatsapp === demoWhatsAppNumber && <p>WhatsApp links use a demo number.</p>}
    </div>
    <div className="pricing-grid">
      {packages.map((tier) => {
        const scope = tier[billing];
        const price = scope.prices && `${currency} ${scope.prices[currency].toLocaleString("en-US")}`;
        const message = [
          "Hi Fullframe Studio! I’d like to discuss a project.",
          `Tier: ${tier.name}`,
          `Engagement: ${engagement}`,
          price && `Indicative price: ${pricing.from} ${price}`,
          `Scope: ${scope.includes.join(", ")}`,
          requirements.trim() && `Requirements: ${requirements.trim()}`,
        ].filter(Boolean).join("\n");
        return <article className="pricing-card" data-featured={tier.featured || undefined} key={tier.id} id={`package-${tier.id}`}>
          <h2>{tier.name}</h2>
          <p className="price">{price
            ? <>{pricing.from} <strong>{price}</strong> {billing === "monthly" ? "/ month" : "/ project"}</>
            : <strong>{pricing.custom}</strong>}</p>
          <p className="muted audience">{scope.audience}</p>
          <ul>{scope.includes.map((item) => <li key={item}>{item}</li>)}</ul>
          <a className="studio-pill" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`}
            target="_blank" rel="noopener noreferrer"
            aria-label={`Contact on WhatsApp about ${tier.name} (opens in a new tab)`}
            onClick={() => track("package_selected", { package: tier.id, billing, currency })}>
            Contact on WhatsApp <Arrow />
          </a>
        </article>;
      })}
    </div>
  </>;
}
