"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import type { Tier, Billing, Currency } from "@/content/packages";
import { site } from "@/content/site";
import { track } from "@/lib/analytics";
import { whatsappLink } from "@/lib/whatsapp";
import { Arrow } from "./ui";
import { WeddingQuote } from "./wedding-quote";

const pricing = site.pricing;
const billingOptions = [["monthly", pricing.monthly], ["project", pricing.project]] as const;
const currencies = ["NPR", "USD"] as const;

export function Pricing({ whatsapp, packages }: { whatsapp: string; packages: Tier[] }) {
  const [currency, setCurrency] = useState<Currency>("NPR");
  const [billing, setBilling] = useState<Billing>("monthly");
  const engagement = billing === "monthly" ? pricing.monthly : pricing.project;

  if (!packages.length) return <p className="pricing-empty">{whatsapp ? "Message us below for a quote." : "No packages are listed right now."}</p>;

  return <>
    <div className="pricing-controls">
      <fieldset className="pricing-switch">
        <legend className="sr-only">{pricing.billing}</legend>
        <div className="pricing-switch-options">
          {billingOptions.map(([value, label]) => <label key={value}>
            <input className="sr-only" type="radio" name="package-billing" value={value}
              checked={billing === value} onChange={() => setBilling(value)} />
            <span>{label}</span>
          </label>)}
        </div>
      </fieldset>
      <fieldset className="pricing-switch">
        <legend className="sr-only">{pricing.currency}</legend>
        <div className="pricing-switch-options">
          {currencies.map(item => <label key={item}>
            <input className="sr-only" type="radio" name="package-currency" value={item}
              checked={currency === item} onChange={() => setCurrency(item)} />
            <span>{item}</span>
          </label>)}
        </div>
      </fieldset>
    </div>
    <section className="pricing-grid" aria-label="Compare packages">
      {packages.map((tier) => {
        const scope = tier[billing];
        const price = scope.prices && `${currency} ${scope.prices[currency].toLocaleString("en-US")}`;
        const cadence = billing === "monthly" ? "per month" : "per project";
        const enquiryHref = `/contact?${new URLSearchParams({ package: tier.id, billing, currency })}#contact`;
        const selectPackage = () => track("package_selected", { package: tier.id, billing, currency });
        const message = [
          "Hi Fullframe Studio! I’d like to discuss a project.",
          `Tier: ${tier.name}`,
          `Engagement: ${engagement}`,
          price && `Indicative price: ${pricing.from} ${price}`,
          `Scope: ${scope.includes.join(", ")}`,
        ].filter(Boolean).join("\n");
        return <article className="pricing-card" data-featured={tier.featured || undefined} key={tier.id} id={`package-${tier.id}`}>
          <header className="pricing-card-header">
            <h2>{tier.name}</h2>
            {tier.featured && <span>Recommended</span>}
          </header>
          {price ? <p className="pricing-card-price" key={`${billing}-${currency}`}><span>{pricing.from}</span> <strong>{price}</strong> <span>{cadence}</span></p>
            : <p className="pricing-card-price"><strong>{pricing.custom}</strong></p>}
          <p className="pricing-card-audience" key={`audience-${billing}`}>{scope.audience}</p>
          {scope.includes.length > 0 && <ul aria-label={`Included in ${tier.name}`} key={`includes-${billing}`}>
            {scope.includes.map((item, index) => <li key={index} style={{ "--i": index } as CSSProperties}>{item}</li>)}
          </ul>}
          <div className="pricing-card-actions">
            {whatsapp ? <>
              <a className="studio-pill" href={whatsappLink(whatsapp, message)} onClick={selectPackage}
                aria-label={`Message on WhatsApp about ${tier.name}`}>WhatsApp <Arrow diagonal /></a>
              <a className="pricing-call" href={`tel:+${whatsapp}`} onClick={selectPackage}
                aria-label={`Call about ${tier.name}`}>Call us</a>
            </> : <Link className="studio-pill" href={enquiryHref} aria-label={`Enquire about ${tier.name}`}>Enquire <Arrow /></Link>}
          </div>
        </article>;
      })}
    </section>
    {billing === "project" && <WeddingQuote currency={currency} whatsapp={whatsapp} />}
  </>;
}
