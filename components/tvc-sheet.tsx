"use client";

import { useEffect, useState, type FormEvent } from "react";
import { tvc } from "@/content/tvc";
import { track } from "@/lib/analytics";
import { whatsappLink } from "@/lib/whatsapp";
import { CollinsModalSheet } from "./collins-modal-sheet";
import { Arrow } from "./ui";

const isVideo = (src: string) => /\.(mp4|webm|mov)(\?|$)/i.test(src);

function Pills({ name, label, items, value, onChange }: { name: string; label: string; items: string[]; value: string; onChange: (value: string) => void }) {
  return <fieldset className="pricing-switch tvc-field">
    <legend>{label}</legend>
    <div className="pricing-switch-options">
      {items.map(item => <label key={item}>
        <input className="sr-only" type="radio" name={name} value={item} checked={value === item} onChange={() => onChange(item)} />
        <span>{item}</span>
      </label>)}
    </div>
  </fieldset>;
}

/** A premium prompt on the Packages page that opens a TV commercial brief in a sheet. Opens from #tvc too. */
export function TvcPrompt({ whatsapp, reel, poster }: { whatsapp: string; reel: string; poster: string }) {
  const [open, setOpen] = useState(false);
  const [brand, setBrand] = useState("");
  const [length, setLength] = useState("");
  const [budget, setBudget] = useState("");
  const [timeline, setTimeline] = useState("");
  const [brief, setBrief] = useState("");

  useEffect(() => {
    const read = () => { if (window.location.hash === "#tvc") setOpen(true); };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const show = () => { setOpen(true); track("package_selected", { package: "tvc", billing: "project", currency: "NPR" }); };

  const message = [
    "Hi Fullframe Studio! We’re planning a TV commercial.",
    brand && `Brand: ${brand}`,
    length && `Length: ${length}`,
    budget && `Budget: ${budget}`,
    timeline && `On air: ${timeline}`,
    brief && `Brief: ${brief}`,
  ].filter(Boolean).join("\n");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    track("package_selected", { package: "tvc-brief", billing: "project", currency: "NPR" });
    if (whatsapp) window.open(whatsappLink(whatsapp, message), "_blank", "noopener");
    else window.location.href = "/packages";
  };

  return <>
    <button type="button" className="tvc-trigger" onClick={show} aria-haspopup="dialog">
      Want a TVC? <span>Let’s discuss</span> <Arrow diagonal />
    </button>

    <CollinsModalSheet open={open} onClose={() => setOpen(false)} theme="dark" className="tvc-sheet" ariaLabel="TV commercials">
      <article className="tvc">
        <header className="tvc-hero">
          <p className="tvc-eyebrow">{tvc.eyebrow}</p>
          <h2>{tvc.title}</h2>
          <p className="tvc-intro">{tvc.intro}</p>
        </header>
        {open && (reel || poster) && <div className="tvc-media">
          {reel && isVideo(reel) ? <video src={reel} poster={poster || undefined} muted autoPlay loop playsInline aria-hidden="true" />
            : <img src={poster} alt="" />}
        </div>}

        <section className="tvc-section" aria-labelledby="tvc-includes">
          <h3 id="tvc-includes">What’s included</h3>
          <ul className="tvc-rows">
            {tvc.includes.map(item => <li key={item.name}><span>{item.name}</span><span>{item.detail}</span></li>)}
          </ul>
        </section>

        <section className="tvc-section" aria-labelledby="tvc-steps">
          <h3 id="tvc-steps">How it works</h3>
          <ol className="tvc-steps">
            {tvc.steps.map((step, index) => <li key={step.name}>
              <span className="tvc-step-number">{String(index + 1).padStart(2, "0")}</span>
              <span className="tvc-step-name">{step.name}</span>
              <span className="tvc-step-detail">{step.detail}</span>
            </li>)}
          </ol>
        </section>

        <section className="tvc-section" aria-labelledby="tvc-brief">
          <h3 id="tvc-brief">Tell us about it</h3>
          <form className="tvc-form" onSubmit={submit}>
            <label className="tvc-input">
              <span>Brand or company</span>
              <input value={brand} onChange={event => setBrand(event.target.value)} autoComplete="organization" required />
            </label>
            <Pills name="tvc-length" label="Spot length" items={tvc.lengths} value={length} onChange={setLength} />
            <Pills name="tvc-budget" label="Production budget" items={tvc.budgets} value={budget} onChange={setBudget} />
            <Pills name="tvc-timeline" label="When should it go on air?" items={tvc.timelines} value={timeline} onChange={setTimeline} />
            <label className="tvc-input">
              <span>The idea, product or campaign (optional)</span>
              <textarea rows={3} value={brief} onChange={event => setBrief(event.target.value)} />
            </label>
            <div className="tvc-actions">
              <button type="submit" className="studio-pill tvc-submit">{whatsapp ? "Send brief on WhatsApp" : "Send brief"} <Arrow diagonal /></button>
              {whatsapp && <a className="pricing-call" href={`tel:+${whatsapp}`}>Or call us</a>}
            </div>
          </form>
        </section>
      </article>
    </CollinsModalSheet>
  </>;
}
