"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { events, production, retainer, weddingQuote } from "@/content/quotes";
import { QuoteBuilder } from "./quote-builder";
import { TvcPrompt } from "./tvc-sheet";

const ease = [0.19, 1, 0.22, 1] as const;
const tabs = [
  { id: "retainer", name: "Retainer" },
  { id: "project", name: "Project" },
] as const;
// The cheapest single event at the cheapest coverage.
// The lowest wedding quote: the events every booking must include, at the cheapest coverage.
const requiredEvents = weddingQuote.options.reduce((sum, item) => sum + (item.kind === "toggle" && item.required ? item.price : 0), 0);
const cheapestWedding = Math.round(requiredEvents * Math.min(...weddingQuote.choices[0].options.map(item => item.factor ?? 1)) / 500) * 500;
const projectTypes = [
  { id: "production", name: "Brand shoot", from: production.bases[0].price },
  { id: "events", name: "Events", from: events.bases[0].price },
  { id: "weddings", name: "Weddings", from: cheapestWedding },
] as const;

type Tab = (typeof tabs)[number]["id"];
type ProjectType = (typeof projectTypes)[number]["id"];

function Segmented<T extends string>({ name, label, items, value, onChange, size = "large" }: {
  name: string; label: string; value: T; onChange: (value: T) => void; size?: "large" | "small";
  items: readonly { id: T; name: string; note?: string }[];
}) {
  return <LayoutGroup id={name}>
    <div className={`pricing-tabs pricing-tabs-${size}`} role="radiogroup" aria-label={label}>
      {items.map(item => {
        const active = item.id === value;
        return <label key={item.id} data-active={active || undefined}>
          <input className="sr-only" type="radio" name={name} value={item.id} checked={active} onChange={() => onChange(item.id)} />
          {active && <motion.span className="pricing-tabs-indicator" layoutId="indicator" transition={{ duration: 0.6, ease }} />}
          <span className="pricing-tabs-name">{item.name}{item.note && <em> {item.note}</em>}</span>
        </label>;
      })}
    </div>
  </LayoutGroup>;
}

export function Pricing({ whatsapp, reel, poster }: { whatsapp: string; reel: string; poster: string }) {
  const [tab, setTab] = useState<Tab>("retainer");
  const [type, setType] = useState<ProjectType>("production");

  // Deep links: /packages#retainer, #project, #production, #events, #weddings.
  useEffect(() => {
    const read = () => {
      const hash = window.location.hash.slice(1);
      if (hash === "retainer" || hash === "project") setTab(hash);
      if (projectTypes.some(item => item.id === hash)) { setTab("project"); setType(hash as ProjectType); }
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const go = (next: Tab, nextType = type) => {
    setTab(next); setType(nextType);
    history.replaceState(null, "", `#${next === "project" ? nextType : next}`);
  };

  const view = tab === "retainer" ? "retainer" : type;
  const motionProps = {
    initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 },
    transition: { duration: 0.5, ease },
  };

  return <>
    <header className="pricing-head">
      <h1>Start a project.</h1>
      <Segmented name="pricing-tab" label="Engagement type" items={tabs} value={tab} onChange={next => go(next)} />
      <TvcPrompt whatsapp={whatsapp} reel={reel} poster={poster} />
    </header>
    <AnimatePresence initial={false}>
      {tab === "project" && <motion.div key="types" className="pricing-types"
        initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
        transition={{ duration: 0.5, ease }}>
        <Segmented name="pricing-type" label="Project type" size="small" value={type} onChange={next => go("project", next)}
          items={projectTypes.map(item => ({ id: item.id, name: item.name, note: `from ${item.from / 1000}k` }))} />
      </motion.div>}
    </AnimatePresence>
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={view} {...motionProps}>
        {view === "retainer" && <QuoteBuilder builder={retainer} whatsapp={whatsapp} />}
        {view === "production" && <QuoteBuilder builder={production} whatsapp={whatsapp} />}
        {view === "events" && <QuoteBuilder builder={events} whatsapp={whatsapp} />}
        {view === "weddings" && <QuoteBuilder builder={weddingQuote} whatsapp={whatsapp} />}
      </motion.div>
    </AnimatePresence>
  </>;
}
