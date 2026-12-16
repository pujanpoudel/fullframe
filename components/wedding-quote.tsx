"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { weddings, type Currency } from "@/content/packages";
import { track } from "@/lib/analytics";
import { whatsappLink } from "@/lib/whatsapp";
import { Arrow } from "./ui";

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

export function WeddingQuote({ currency, whatsapp }: { currency: Currency; whatsapp: string }) {
  const [events, setEvents] = useState<string[]>(weddings.defaults);
  const [extras, setExtras] = useState<string[]>([]);
  const [coverageId, setCoverageId] = useState(weddings.coverage[0].id);
  const coverage = weddings.coverage.find(item => item.id === coverageId) ?? weddings.coverage[0];

  const chosenEvents = weddings.events.filter(item => events.includes(item.id));
  const chosenExtras = weddings.extras.filter(item => extras.includes(item.id));
  const totalNpr = chosenEvents.reduce((sum, item) => sum + roundTo(item.price * coverage.share, 500), 0)
    + chosenExtras.reduce((sum, item) => sum + item.price, 0);
  const format = (npr: number) => currency === "NPR"
    ? `NPR ${npr.toLocaleString("en-US")}`
    : `USD ${roundTo(npr / weddings.usdRate, 5).toLocaleString("en-US")}`;
  const price = format(totalNpr);

  // The total counts smoothly to its new value instead of jumping.
  const reduce = useReducedMotion();
  const [shownNpr, setShownNpr] = useState(totalNpr);
  const shownRef = useRef(totalNpr);
  useEffect(() => {
    if (reduce) { shownRef.current = totalNpr; setShownNpr(totalNpr); return; }
    const controls = animate(shownRef.current, totalNpr, {
      duration: 0.7, ease: [0.19, 1, 0.22, 1],
      onUpdate: value => { shownRef.current = value; setShownNpr(value); },
    });
    return () => controls.stop();
  }, [totalNpr, reduce]);
  const shownPrice = Math.abs(shownNpr - totalNpr) < 1 ? price : currency === "NPR"
    ? `NPR ${(Math.round(shownNpr / 100) * 100).toLocaleString("en-US")}`
    : `USD ${Math.round(shownNpr / weddings.usdRate).toLocaleString("en-US")}`;

  const toggle = (list: string[], set: (next: string[]) => void, id: string) =>
    set(list.includes(id) ? list.filter(item => item !== id) : [...list, id]);
  const message = [
    "Hi Fullframe Studio! I’d like a wedding quote.",
    `Events: ${chosenEvents.map(item => item.name).join(", ")}`,
    `Coverage: ${coverage.name}`,
    chosenExtras.length > 0 && `Extras: ${chosenExtras.map(item => item.name).join(", ")}`,
    `Indicative price: ${price}`,
    "Wedding date and venue: ",
  ].filter(Boolean).join("\n");
  const enquire = () => track("package_selected", { package: "wedding", billing: "project", currency });
  const empty = chosenEvents.length === 0;

  return <section className="wedding-quote" aria-labelledby="wedding-quote-title">
    <header>
      <h2 id="wedding-quote-title">Weddings</h2>
      <p>Choose the events you want covered. The estimate updates as you go.</p>
    </header>
    <div className="wedding-quote-body">
      <div className="wedding-quote-options">
        <fieldset className="pricing-switch">
          <legend>Events</legend>
          <div className="pricing-switch-options">
            {weddings.events.map(item => <label key={item.id}>
              <input className="sr-only" type="checkbox" checked={events.includes(item.id)}
                onChange={() => toggle(events, setEvents, item.id)} />
              <span>{item.name} · {format(roundTo(item.price * coverage.share, 500))}</span>
            </label>)}
          </div>
        </fieldset>
        <fieldset className="pricing-switch">
          <legend>Coverage</legend>
          <div className="pricing-switch-options">
            {weddings.coverage.map(item => <label key={item.id}>
              <input className="sr-only" type="radio" name="wedding-coverage" value={item.id}
                checked={coverageId === item.id} onChange={() => setCoverageId(item.id)} />
              <span>{item.name}</span>
            </label>)}
          </div>
        </fieldset>
        <fieldset className="pricing-switch">
          <legend>Extras</legend>
          <div className="pricing-switch-options">
            {weddings.extras.map(item => <label key={item.id} title={item.detail}>
              <input className="sr-only" type="checkbox" checked={extras.includes(item.id)}
                onChange={() => toggle(extras, setExtras, item.id)} />
              <span>+ {item.name} · {format(item.price)}</span>
            </label>)}
          </div>
        </fieldset>
      </div>
      <aside className="wedding-quote-summary" aria-live="polite">
        {empty ? <p className="pricing-card-price"><strong>Pick an event</strong></p>
          : <p className="pricing-card-price"><span>From</span> <strong className="wedding-quote-total"><span aria-hidden="true">{shownPrice}</span><span className="sr-only">{price}</span></strong> <span>for {chosenEvents.length} {chosenEvents.length === 1 ? "event" : "events"}</span></p>}
        <ul aria-label="Included in your wedding quote">
          {chosenEvents.map(item => <li key={item.id}>{item.name}: {item.detail}</li>)}
          {chosenExtras.map(item => <li key={item.id}>{item.name}: {item.detail}</li>)}
          <li>{coverage.includes}</li>
          <li>1 revision round on films. Delivery in 4–6 weeks</li>
        </ul>
        <p className="wedding-quote-note">Travel outside Kathmandu Valley and stays are billed at cost. 30% advance to hold the date.</p>
        {!empty && <div className="pricing-card-actions">
          {whatsapp ? <a className="studio-pill" href={whatsappLink(whatsapp, message)} onClick={enquire}>
            Check our dates <Arrow diagonal />
          </a> : <Link className="studio-pill" href="/contact#contact"
            onClick={enquire}>Enquire <Arrow /></Link>}
        </div>}
      </aside>
    </div>
  </section>;
}
