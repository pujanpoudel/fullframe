"use client";

import { useState, type ReactNode } from "react";
import { topics, type Topic } from "@/content/blog";
import type { Billing, Currency, Scope, Tier } from "@/content/packages";
import { studioPackages, studioServices, studioStories, studioTeam } from "@/lib/cms/catalog";
import type { StudioContent, StudioStory } from "@/lib/cms/model";
import { AdminListRow, AdminMediaPreview } from "./studio-admin-list";

export const catalogSections = ["Stories", "Team", "Services", "Packages"] as const;
export type CatalogSection = typeof catalogSections[number];
type MediaField = (label: string, value: string, change: (value: string) => void) => ReactNode;

function Field({ label, value, change, rows, type = "text", hint }: {
  label: string; value: string; change: (value: string) => void; rows?: number; type?: string; hint?: string;
}) {
  return <label className="admin-field">{label}
    {rows ? <textarea rows={rows} value={value} onChange={event => change(event.target.value)} />
      : <input type={type} value={value} onChange={event => change(event.target.value)} />}
    {hint && <small>{hint}</small>}
  </label>;
}

function Lines({ label, values, change }: { label: string; values: readonly string[]; change: (values: string[]) => void }) {
  return <Field label={label} value={values.join("\n")} rows={4} hint="One item per line"
    change={value => change(value ? value.split("\n") : [])} />;
}

function Toggle({ label, checked, change }: { label: string; checked: boolean; change: (checked: boolean) => void }) {
  return <label className="admin-checkbox"><input type="checkbox" checked={checked}
    onChange={event => change(event.target.checked)} />{label}</label>;
}

type Summary = { title: string; description?: string; meta: string; preview?: string };
type Remove = (title: string, run: () => void) => void;

function CatalogList<T>({ label, items, change, create, summary, edit, remove }: {
  label: string; items: T[]; change: (items: T[]) => void; create: () => T;
  summary: (item: T) => Summary; edit: (item: T, update: (item: T) => void) => ReactNode; remove: Remove;
}) {
  const [open, setOpen] = useState<number | null>(null);
  function move(index: number, direction: number) {
    const next = [...items];
    const target = index + direction;
    [next[index], next[target]] = [next[target], next[index]];
    change(next);
    setOpen(target);
  }
  return <>
    <div className="admin-section-title">
      <span>{items.length} {items.length === 1 ? label : (label === "story" ? "stories" : label + "s")}</span>
      <button type="button" className="admin-primary" onClick={() => {
        change([...items, create()]);
        setOpen(items.length);
      }}>Add {label}</button>
    </div>
    <ul className="admin-list">
      {items.map((item, index) => {
        const details = summary(item);
        return <AdminListRow key={index} {...details} expanded={index === open} onToggle={expanded => setOpen(expanded ? index : null)}>
          <div className="admin-editor">
            <div>{edit(item, replacement => change(items.map((entry, position) => position === index ? replacement : entry)))}</div>
            <aside className="admin-row-preview">
              <h3>Preview</h3>
              {details.preview && <AdminMediaPreview key={details.preview} src={details.preview} alt={details.title} />}
              <strong>{details.title}</strong>
              <p>{details.description}</p>
              <div className="admin-order">
                <button type="button" className="studio-pill" disabled={index === 0} onClick={() => move(index, -1)}>Move earlier</button>
                <button type="button" className="studio-pill" disabled={index === items.length - 1} onClick={() => move(index, 1)}>Move later</button>
              </div>
              <button type="button" className="admin-danger" onClick={() => remove(details.title, () => {
                change(items.filter((_, position) => position !== index));
                setOpen(null);
              })}>Remove {label}</button>
            </aside>
          </div>
        </AdminListRow>;
      })}
    </ul>
  </>;
}

const urlHint = "Use lowercase words and hyphens. Changing this also changes the page link.";

function StoryEditor({ story, change, media, services }: {
  story: StudioStory; change: (story: StudioStory) => void; media: MediaField; services: ReturnType<typeof studioServices>;
}) {
  return <>
    <Field label="Story title" value={story.title} change={title => change({ ...story, title })} />
    <Field label="Story URL name" value={story.slug} hint={urlHint} change={slug => change({ ...story, slug })} />
    <Field label="Summary" rows={3} value={story.description} change={description => change({ ...story, description })} />
    <div className="admin-field-pair">
      <Field label="Author" value={story.author} change={author => change({ ...story, author })} />
      <Field label="Article date" type="date" value={story.published.slice(0, 10)} change={published => change({ ...story, published })} />
      <label className="admin-field">Topic<select value={story.topic} onChange={event => change({ ...story, topic: event.target.value as Topic })}>
        {Object.entries(topics).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select></label>
      <label className="admin-field">Related service<select value={story.service} onChange={event => change({ ...story, service: event.target.value })}>
        <option value="">None</option>
        {story.service && !services.some(({ slug }) => slug === story.service) && <option value={story.service}>Unavailable service</option>}
        {services.map(service => <option key={service.slug} value={service.slug}>{service.name}</option>)}
      </select></label>
    </div>
    {media("Cover image", story.cover?.src ?? "", src => change({ ...story, cover: src ? { src, alt: story.cover?.alt ?? "" } : undefined }))}
    {story.cover && <Field label="Cover image description" value={story.cover.alt}
      change={alt => change({ ...story, cover: { src: story.cover!.src, alt } })} />}
    <Toggle label="Feature in the Stories slideshow" checked={!!story.feature} change={checked =>
      change({ ...story, feature: checked ? { title: "", image: "", alt: "" } : undefined })} />
    {story.feature && <fieldset className="admin-catalog-group"><legend>Slideshow feature</legend>
      <Field label="Slideshow title" value={story.feature.title} hint="Leave blank to use the story title."
        change={title => change({ ...story, feature: { ...story.feature!, title } })} />
      {media("Slideshow image", story.feature.image, image => change({ ...story, feature: { ...story.feature!, image } }))}
      {!!story.feature.image && <Field label="Slideshow image description" value={story.feature.alt} change={alt => change({ ...story, feature: { ...story.feature!, alt } })} />}
    </fieldset>}

    <h3>Article body</h3>
    {story.sections.map((section, index) => {
      const update = (patch: Partial<typeof section>) => change({
        ...story, sections: story.sections.map((entry, position) => position === index ? { ...entry, ...patch } : entry),
      });
      return <fieldset key={index} className="admin-catalog-group"><legend>Section {index + 1}</legend>
        <Field label="Section heading" value={section.title} change={title => update({ title })} />
        <Field label="Paragraphs" value={section.paragraphs.join("\n\n")} rows={7} hint="Leave a blank line between paragraphs."
          change={value => update({ paragraphs: value ? value.split("\n\n") : [] })} />
        <Lines label="Checklist (optional)" values={section.checklist ?? []} change={checklist => update({ checklist: checklist.length ? checklist : undefined })} />
        <button type="button" className="admin-danger" onClick={() => change({ ...story, sections: story.sections.filter((_, i) => i !== index) })}>Remove section</button>
      </fieldset>;
    })}
    <button type="button" className="studio-pill" onClick={() => change({
      ...story, sections: [...story.sections, { title: "", paragraphs: [] }],
    })}>Add article section</button>

    <h3>References</h3>
    {story.sources?.map((source, index) => {
      const update = (patch: Partial<typeof source>) => change({
        ...story, sources: story.sources?.map((entry, position) => position === index ? { ...entry, ...patch } : entry),
      });
      return <fieldset key={index} className="admin-catalog-group"><legend>Reference {index + 1}</legend>
        <Field label="Link label" value={source.label} change={label => update({ label })} />
        <Field label="Reference URL" value={source.href} change={href => update({ href })} />
        <button type="button" className="admin-danger"
          onClick={() => change({ ...story, sources: story.sources?.filter((_, i) => i !== index) })}>Remove reference</button>
      </fieldset>;
    })}
    <button type="button" className="studio-pill" onClick={() => change({
      ...story, sources: [...(story.sources ?? []), { label: "", href: "" }],
    })}>Add reference</button>
  </>;
}

const billingNames: Record<Billing, string> = { monthly: "Monthly", project: "One-time project" };
const currencies: Currency[] = ["NPR", "USD"];

function PackageEditor({ tier, change }: { tier: Tier; change: (tier: Tier) => void }) {
  return <>
    <Field label="Package name" value={tier.name} change={name => change({ ...tier, name })} />
    <Toggle label="Highlight this package" checked={!!tier.featured} change={featured => change({ ...tier, featured })} />
    {(Object.entries(billingNames) as [Billing, string][]).map(([billing, name]) => {
      const scope = tier[billing];
      const update = (patch: Partial<Scope>) => change({ ...tier, [billing]: { ...scope, ...patch } });
      return <fieldset key={billing} className="admin-catalog-group"><legend>{name}</legend>
        <Toggle label="Offer a custom quote" checked={scope.prices === null}
          change={checked => update({ prices: checked ? null : { NPR: 0, USD: 0 } })} />
        {scope.prices && <div className="admin-field-pair">
          {currencies.map(currency => <label className="admin-field" key={currency}>Price ({currency})
            <input type="number" min="0" max="1000000000" step="1" value={scope.prices?.[currency]}
              onChange={event => update({ prices: { ...scope.prices!, [currency]: Number(event.target.value) } })} />
          </label>)}
        </div>}
        <Field label="Who it’s for" value={scope.audience} change={audience => update({ audience })} />
        <Lines label="What’s included" values={scope.includes} change={includes => update({ includes })} />
      </fieldset>;
    })}
  </>;
}

export function StudioAdminCatalog({ section, content, update, media, remove }: {
  section: CatalogSection; content: StudioContent; update: <K extends keyof StudioContent>(key: K, value: StudioContent[K]) => void;
  media: MediaField; remove: Remove;
}) {
  const services = studioServices(content);
  const packages = studioPackages(content);

  if (section === "Stories") return <CatalogList<StudioStory> label="story" items={studioStories(content)} change={stories => update("stories", stories)} remove={remove}
    create={() => ({ slug: `story-${Date.now()}`, title: "Untitled story", author: "Fullframe Studio", topic: "creative", service: "",
      description: "", published: new Date().toISOString().slice(0, 10), sections: [] })}
    summary={story => ({ title: story.title || "Untitled story", description: story.description, preview: story.cover?.src ?? story.feature?.image,
      meta: `${topics[story.topic]} · ${story.published.slice(0, 10)}${story.feature ? " · Featured" : ""}` })}
    edit={(story, change) => <StoryEditor story={story} change={change} media={media} services={services} />} />;

  if (section === "Team") {
    const team = studioTeam(content);
    return <>
      <ul className="admin-list"><AdminListRow title="Team page" preview={team.image} description={team.subtitle} meta="Page introduction and main image">
        <Field label="Page title" value={team.title} change={title => update("team", { ...team, title })} />
        <Field label="Subtitle" value={team.subtitle} change={subtitle => update("team", { ...team, subtitle })} />
        <Field label="Overview" value={team.overview} rows={4} change={overview => update("team", { ...team, overview })} />
        {media("Team hero image", team.image, image => update("team", { ...team, image }))}
        <Field label="Hero image description" value={team.alt} change={alt => update("team", { ...team, alt })} />
      </AdminListRow></ul>
      <CatalogList label="team card" items={team.roles} change={roles => update("team", { ...team, roles })} remove={remove}
        create={() => ({ title: "New team card", image: "", artwork: "" })}
        summary={role => ({ title: role.title || "New team card", description: role.artwork, meta: "Team page card", preview: role.image })}
        edit={(role, change) => <>
          <Field label="Name or discipline" value={role.title} change={title => change({ ...role, title })} />
          <Field label="Role or caption" value={role.artwork} rows={3} change={artwork => change({ ...role, artwork })} />
          {media("Team card photo", role.image, image => change({ ...role, image }))}
        </>} />
    </>;
  }

  if (section === "Services") return <CatalogList<ReturnType<typeof studioServices>[number]> label="service" items={services} change={items => update("services", items)} remove={remove}
    create={() => ({ slug: `service-${Date.now()}`, name: "New service", outcome: "", intro: "", audience: "", measure: "", packages: [], details: [], faq: ["", ""] })}
    summary={service => ({ title: service.name || "New service", description: service.outcome, meta: service.homeName !== undefined ? "Featured on homepage" : "Services directory" })}
    edit={(service, change) => <>
      <Field label="Service name" value={service.name} change={name => change({ ...service, name })} />
      <Field label="Service URL name" value={service.slug} hint={urlHint} change={slug => change({ ...service, slug })} />
      <Field label="Directory summary" value={service.outcome} change={outcome => change({ ...service, outcome })} />
      <Field label="Service introduction" value={service.intro} rows={4} change={intro => change({ ...service, intro })} />
      <Lines label="Deliverables" values={service.details} change={details => change({ ...service, details })} />
      <Field label="Who it’s for" value={service.audience} rows={3} change={audience => change({ ...service, audience })} />
      <Field label="What we measure" value={service.measure} rows={3} change={measure => change({ ...service, measure })} />
      <Field label="Frequently asked question" value={service.faq[0]} change={question => change({ ...service, faq: [question, service.faq[1]] })} />
      <Field label="Answer" value={service.faq[1]} rows={3} change={answer => change({ ...service, faq: [service.faq[0], answer] })} />
      <fieldset className="admin-catalog-group"><legend>Included in these packages</legend>
        {packages.map(tier => <Toggle key={tier.id} label={tier.name} checked={service.packages.includes(tier.id)}
          change={checked => change({ ...service, packages: checked ? [...service.packages, tier.id] : service.packages.filter(id => id !== tier.id) })} />)}
      </fieldset>
      <Toggle label="Feature on the homepage" checked={service.homeName !== undefined}
        change={checked => change({ ...service, homeName: checked ? "" : undefined, homeDescription: checked ? "" : undefined })} />
      {service.homeName !== undefined && <>
        <Field label="Homepage name" hint="Leave blank to use the service name." value={service.homeName} change={homeName => change({ ...service, homeName })} />
        <Field label="Homepage summary" hint="Leave blank to use the directory summary." value={service.homeDescription ?? ""} change={homeDescription => change({ ...service, homeDescription })} />
      </>}
    </>} />;

  return <CatalogList label="package" items={packages} change={items => update("packages", items)} remove={remove}
    create={() => ({ id: `package-${Date.now()}`, name: "New package",
      monthly: { prices: null, audience: "", includes: [] }, project: { prices: null, audience: "", includes: [] } })}
    summary={tier => ({
      title: tier.name || "New package",
      description: (Object.entries(billingNames) as [Billing, string][]).map(([billing, label]) => {
        const price = tier[billing].prices;
        return `${label}: ${price ? `NPR ${price.NPR.toLocaleString("en-US")} / USD ${price.USD.toLocaleString("en-US")}` : "Custom quote"}`;
      }).join(" · "),
      meta: tier.featured ? "Highlighted package" : "Package page",
    })} edit={(tier, change) => <PackageEditor tier={tier} change={change} />} />;
}
