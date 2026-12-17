"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import type { QuoteBuilder as Builder, QuoteOption } from "@/content/quotes";
import { track } from "@/lib/analytics";
import { whatsappLink } from "@/lib/whatsapp";
import { Arrow } from "./ui";

const ease = [0.19, 1, 0.22, 1] as const;
const roundTo = (value: number, step: number) => Math.round(value / step) * step;
const format = (npr: number) => `NPR ${roundTo(npr, 100).toLocaleString("en-US")}`;
const cadenceLabel = { month: "per month", project: "per project", event: "per event" } as const;
const short = { month: "/mo", project: "/project", event: "/event" } as const;

/** Counts smoothly to a new value instead of jumping. */
function useCountUp(target: number) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(target);
  const ref = useRef(target);
  useEffect(() => {
    if (reduce) { ref.current = target; setShown(target); return; }
    const controls = animate(ref.current, target, {
      duration: 0.7, ease, onUpdate: value => { ref.current = value; setShown(value); },
    });
    return () => controls.stop();
  }, [target, reduce]);
  return shown;
}

type Line = { name: string; amount: number; from?: boolean; atCost?: boolean; noDiscount?: boolean };

export function QuoteBuilder({ builder, whatsapp }: { builder: Builder; whatsapp: string }) {
  const [baseId, setBaseId] = useState(builder.bases.find(base => base.featured)?.id ?? builder.bases[0].id);
  const [choices, setChoices] = useState<Record<string, string>>(
    () => Object.fromEntries(builder.choices.map(choice => [choice.id, choice.options[0].id])));
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [toggles, setToggles] = useState<string[]>(
    () => builder.options.filter(option => option.kind === "toggle" && (option.on || option.required)).map(option => option.id));
  // Monthly spend in NPR for "spend" options such as Meta ads; absent means off.
  const [spends, setSpends] = useState<Record<string, number>>({});
  const [name, setName] = useState("");
  const [about, setAbout] = useState("");
  const aboutLabel = builder.about ?? (builder.cadence === "month" ? "Business name" : "Date and location");

  const base = builder.bases.find(item => item.id === baseId) ?? builder.bases[0];
  const picked = builder.choices.map(choice => ({ choice, option: choice.options.find(option => option.id === choices[choice.id])! }));
  const factor = picked.reduce((product, { option }) => product * (option.factor ?? 1), 1);
  const priceOf = (option: QuoteOption & { kind: "toggle" | "count" }) =>
    option.kind === "toggle" && option.scaled ? roundTo(option.price * factor, 500) : option.price;
  const included = (option: QuoteOption) => option.kind === "toggle" && !!option.includedIn?.includes(base.id);
  // Drone shots can't outnumber the reels in the plan.
  const maxFor = (option: QuoteOption & { kind: "count" }) => option.perReel ? (base.reels ?? 0) + (counts.reels ?? 0) : option.max;
  const countOf = (option: QuoteOption & { kind: "count" }) => Math.min(counts[option.id] ?? 0, maxFor(option));

  const lines: Line[] = base.price ? [{ name: base.name, amount: base.price }] : [];
  let discount = 0;
  for (const { option } of picked) {
    if (option.price) lines.push({ name: option.name, amount: option.price });
    if (option.discount) discount = Math.max(discount, option.discount);
  }
  for (const option of builder.options) {
    if (option.kind === "count" && countOf(option)) {
      const count = countOf(option);
      lines.push({ name: `${option.name} × ${count}`, amount: option.price * count, from: option.from });
    }
    if (option.kind === "toggle" && toggles.includes(option.id) && !included(option)) {
      lines.push({ name: option.name, amount: priceOf(option), from: option.from, atCost: option.atCost });
    }
    if (option.kind === "spend" && spends[option.id] !== undefined) {
      lines.push({ name: `${option.name} (${Math.round(option.rate * 100)}% of ${format(spends[option.id])})`, amount: spends[option.id] * option.rate, noDiscount: true });
    }
  }
  const subtotal = lines.reduce((sum, line) => sum + line.amount, 0);
  const saving = roundTo(lines.filter(line => !line.noDiscount).reduce((sum, line) => sum + line.amount, 0) * discount, 500);
  const total = subtotal - saving;
  const empty = lines.length === 0;
  const hasFrom = builder.cadence !== "month" || lines.some(line => line.from);
  const shown = useCountUp(total);

  const setCount = (id: string, next: number, max: number) => setCounts(current => ({ ...current, [id]: Math.max(0, Math.min(max, next)) }));
  const toggle = (id: string) => setToggles(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  const toggleSpend = (id: string, suggested: number) => setSpends(current => {
    const next = { ...current };
    if (next[id] === undefined) next[id] = suggested; else delete next[id];
    return next;
  });

  const message = [
    `Hi Fullframe Studio!${name.trim() ? ` I’m ${name.trim()}.` : ""} I’d like to start a project.`,
    "",
    base.price ? `${builder.name}: ${base.name}` : builder.name,
    ...picked.map(({ choice, option }) => `${choice.name}: ${option.name}`),
    ...lines.filter(line => line.name !== base.name).map(line => `+ ${line.name}${line.atCost ? " (at cost)" : ""}`),
    saving > 0 ? `Commitment saving: −${format(saving)}` : null,
    `Estimate: ${hasFrom ? "from " : ""}${format(total)} ${cadenceLabel[builder.cadence]}`,
    "",
    `${aboutLabel}: ${about.trim()}`,
  ].filter(line => line !== null).join("\n");
  const enquire = () => track("package_selected", { package: `${builder.id}-${base.id}`, billing: builder.cadence, currency: "NPR" });

  const groups = builder.groups ?? [{ prefix: "", name: "Extras" }];
  const row = (option: QuoteOption) => {
    const isIncluded = included(option);
    const count = option.kind === "count" ? countOf(option) : 0;
    const spend = option.kind === "spend" ? spends[option.id] : undefined;
    const on = option.kind === "count" ? count > 0 : option.kind === "spend" ? spend !== undefined : isIncluded || toggles.includes(option.id);
    const price = isIncluded ? "Included"
      : option.kind === "spend" ? `${Math.round(option.rate * 100)}% of ad spend`
      : option.kind === "toggle" && option.atCost ? "At cost"
      : `${option.from ? "from " : "+ "}${format(priceOf(option))}${option.kind === "count" ? ` / ${option.unit}` : ""}`;
    return <li key={option.id} className="q-row" data-on={on || undefined}>
      <span className="q-name">{option.name}</span>
      <span className="q-price">{price}</span>
      {option.kind === "count" ? <span className="q-stepper">
        <button type="button" onClick={() => setCount(option.id, count - 1, maxFor(option))} disabled={count === 0}
          aria-label={`Remove one ${option.unit} from ${option.name}`}>−</button>
        <output aria-live="polite" aria-label={option.name}>{count}</output>
        <button type="button" onClick={() => setCount(option.id, count + 1, maxFor(option))} disabled={count >= maxFor(option)}
          aria-label={`Add one ${option.unit} to ${option.name}`}>+</button>
      </span> : <label className="q-switch">
        <input type="checkbox" role="switch" aria-label={option.name} disabled={isIncluded || (option.kind === "toggle" && option.required)}
          checked={option.kind === "spend" ? spend !== undefined : isIncluded || toggles.includes(option.id)}
          onChange={() => option.kind === "spend" ? toggleSpend(option.id, option.suggested) : toggle(option.id)} />
        <span aria-hidden="true" />
      </label>}
      {option.kind === "spend" && spend !== undefined && <label className="q-spend">
        Monthly ad spend
        <input type="number" inputMode="numeric" min={0} step={5000} value={spend}
          onChange={event => setSpends(current => ({ ...current, [option.id]: Math.max(0, Number(event.target.value) || 0) }))} />
        <span>Our fee {format(spend * option.rate)}</span>
      </label>}
    </li>;
  };

  return <div className="q">
    <div className="q-config">
      {builder.bases.length > 1 ? <fieldset className="q-tiers">
        <legend className="sr-only">Plan</legend>
        {builder.bases.map(item => {
          const active = item.id === base.id;
          return <label key={item.id} className="q-tier" data-active={active || undefined}>
            {active && <motion.span className="q-tier-box" layoutId={`${builder.id}-tier`} transition={{ duration: 0.55, ease }} />}
            <input className="sr-only" type="radio" name={`${builder.id}-plan`} checked={active} onChange={() => setBaseId(item.id)} />
            <span className="q-tier-name">{item.name}{item.featured && <small>Recommended</small>}</span>
            <span className="q-tier-price">{format(item.price)}<small>{short[builder.cadence]}</small></span>
            <ul className="q-tier-includes">{item.includes.map(line => <li key={line}>{line}</li>)}</ul>
          </label>;
        })}
      </fieldset> : base.price > 0 && <div className="q-start">
        <p className="q-tier-name">{base.name}<span className="q-tier-price">from {format(base.price)}</span></p>
        <ul className="q-tier-includes">{base.includes.map(line => <li key={line}>{line}</li>)}</ul>
      </div>}

      {picked.filter(({ choice }) => !choice.toggle).map(({ choice, option: current }) => <fieldset key={choice.id} className="q-choice">
        <legend className="q-label">{choice.name}</legend>
        <div className="q-choice-options">
          {choice.options.map(option => <label key={option.id} data-active={option.id === current.id || undefined}>
            <input className="sr-only" type="radio" name={`${builder.id}-${choice.id}`} checked={option.id === current.id}
              onChange={() => setChoices(state => ({ ...state, [choice.id]: option.id }))} />
            {option.name}{option.detail && <small> {option.detail}</small>}{option.price ? <small> + {format(option.price)}</small> : null}
          </label>)}
        </div>
      </fieldset>)}

      {picked.some(({ choice }) => choice.toggle) && <ul className="q-rows">
          {picked.filter(({ choice }) => choice.toggle).map(({ choice, option: current }) => {
            const on = current.id === choice.options[1].id;
            return <li key={choice.id} className="q-row q-row-commit" data-on={on || undefined}>
              <span className="q-name">{choice.toggle!.label}{choice.toggle!.detail && <small>{choice.toggle!.detail}</small>}</span>
              <span className="q-price">{on && saving > 0 ? `− ${format(saving)}` : ""}</span>
              <label className="q-switch">
                <input type="checkbox" role="switch" aria-label={choice.toggle!.label} checked={on}
                  onChange={() => setChoices(state => ({ ...state, [choice.id]: choice.options[on ? 0 : 1].id }))} />
                <span aria-hidden="true" />
              </label>
            </li>;
          })}
      </ul>}

      {groups.map(group => <section key={group.name} aria-label={group.name}>
        <p className="q-label">{group.name}</p>
        <ul className="q-rows">
          {builder.options.filter(option => option.id.startsWith(group.prefix)).map(row)}
        </ul>
      </section>)}
    </div>

    <aside className="q-summary" aria-label="Your estimate">
      <p className="q-label">{builder.bases.length > 1 ? `${base.name} retainer` : builder.name}</p>
      {empty ? <p className="q-total"><strong>Pick an event</strong></p> : <p className="q-total">
        {hasFrom && <span>From</span>}
        <strong aria-hidden="true">{format(shown)}<small>{short[builder.cadence]}</small></strong>
        <span className="sr-only" aria-live="polite">{format(total)} {cadenceLabel[builder.cadence]}</span>
      </p>}
      {lines.length > 1 && <ul className="q-lines">
        {lines.map(line => <li key={line.name}><span>{line.name}</span><span>{line.atCost ? "At cost" : `${line.from ? "from " : ""}${format(line.amount)}`}</span></li>)}
        {saving > 0 && <li><span>Commitment saving</span><span>− {format(saving)}</span></li>}
      </ul>}
      <div className="q-contact">
        <input value={name} onChange={event => setName(event.target.value)} placeholder="Your name" aria-label="Your name" autoComplete="name" />
        <input value={about} onChange={event => setAbout(event.target.value)} placeholder={aboutLabel} aria-label={aboutLabel}
          autoComplete={builder.cadence === "month" ? "organization" : "off"} />
      </div>
      {whatsapp ? <a className="q-cta" href={whatsappLink(whatsapp, message)} target="_blank" rel="noopener noreferrer"
        onClick={enquire} aria-disabled={empty || undefined}>
        <span className="q-cta-long">Connect on</span> WhatsApp <Arrow diagonal />
      </a> : <Link className="q-cta" href="/packages" onClick={enquire}>Send this quote <Arrow /></Link>}
    </aside>
  </div>;
}
