"use client";
import Link from "next/link";
import { StudioWordmark } from "./studio-wordmark";
import { useEffect, useRef, useState } from "react";
import { AdminListRow, AdminMediaPreview, type AdminPageSummary } from "./studio-admin-list";
import { AdminLoading } from "./studio-admin-loading";
import { MAX_PHOTO_BYTES, MAX_VIDEO_BYTES } from "@/lib/cms/upload-limits";
import { demoWhatsAppNumber, normalizeWhatsAppNumber } from "@/lib/whatsapp";
import { socialPlatforms, validSocialProfile } from "@/lib/social-links";
import { catalogSections, StudioAdminCatalog, type CatalogSection } from "./studio-admin-catalog";
import { studioPackages, studioServices, studioStories, studioTeam } from "@/lib/cms/catalog";
import { publishOptions, type PublishScope } from "@/lib/cms/sections";
import type { StudioVersion } from "@/lib/cms/publishing";
import type { Project, StudioContent } from "@/lib/cms/model";
const navSections = ["Overview", "Pages", "Projects", ...catalogSections, "Media library", "Contact settings", "Version history"] as const;
type Section = typeof navSections[number];
const defaultScope: Partial<Record<Section, PublishScope>> = {
  Pages: "home", Projects: "projects", Stories: "stories", Team: "team", Services: "services",
  Packages: "packages", "Contact settings": "contact",
};
const pageEditors: Record<string, CatalogSection> = {
  "/blog": "Stories", "/team": "Team", "/services": "Services", "/packages": "Packages",
};

function pageInDraft(page: AdminPageSummary, draft: StudioContent): AdminPageSummary {
  switch (page.href) {
    case "/blog": {
      const stories = studioStories(draft);
      return { ...page, preview: stories[0]?.cover?.src, details: `${stories.length} stories` };
    }
    case "/team": {
      const team = studioTeam(draft);
      return { ...page, preview: team.image, description: team.subtitle, details: team.overview };
    }
    case "/services":
      return { ...page, details: studioServices(draft).map(service => service.name).join(" · ") };
    case "/packages":
      return { ...page, details: studioPackages(draft).map(tier => tier.name).join(" · ") };
    default:
      return page;
  }
}
export function StudioAdmin({ initial, pageSummaries }: { initial: StudioContent | null; pageSummaries: AdminPageSummary[] }) {
  const [content,setContent] = useState(initial);
  const [section,setSection] = useState<Section>("Overview");
  const [selected,setSelected] = useState<number | null>(null);
  const [contactExpanded, setContactExpanded] = useState(false);
  const [socialExpanded, setSocialExpanded] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    title: string; details: string; action: string; cancel: string; chooseScope?: boolean; run: (scope: PublishScope) => void;
  } | null>(null);
  const [publishScope, setPublishScope] = useState<PublishScope>("all");
  const [versions, setVersions] = useState<StudioVersion[]>([]);
  const [historyState, setHistoryState] = useState<"loading" | "ready" | "error">("loading");
  const [historyRevision, refreshHistory] = useState(0);
  const confirmDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (confirmation) confirmDialog.current?.showModal();
  }, [confirmation]);
  const [password,setPassword] = useState("");
  const [message,setMessage] = useState("");
  const [operation, setOperation] = useState<{ label: string; progress?: number | null } | null>(null);
  const busy = operation !== null;
  const [libraryStatus, setLibraryStatus] = useState<"loading" | "ready" | "error">("loading");
  const signedIn = content !== null;
  useEffect(() => {
    if (!signedIn || section !== "Version history") return;
    const controller = new AbortController();
    setHistoryState("loading");
    fetch("/api/admin/history", { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error("Could not load version history.");
      const history = await response.json();
      if (controller.signal.aborted) return;
      setVersions(history);
      setHistoryState("ready");
    }).catch(() => { if (!controller.signal.aborted) setHistoryState("error"); });
    return () => controller.abort();
  }, [signedIn, section, historyRevision]);
  const [dirty,setDirty] = useState(false);
  const [uploads,setUploads] = useState<string[]>([]);
  useEffect(() => {
    if (!signedIn) return;
    const controller = new AbortController();
    setLibraryStatus("loading");
    fetch("/api/admin/upload", { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Could not load uploaded files.");
        const files: string[] = await response.json();
        if (controller.signal.aborted) return;
        setUploads(current => [...new Set([...current, ...files])]);
        setLibraryStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setLibraryStatus("error"); });
    return () => controller.abort();
  }, [signedIn]);
  useEffect(() => { const warn = (e:BeforeUnloadEvent) => { if (dirty) e.preventDefault(); }; window.addEventListener("beforeunload",warn); return () => window.removeEventListener("beforeunload",warn); },[dirty]);
  async function login(e:React.FormEvent) {
    e.preventDefault();setOperation({ label: "Signing in…" });setMessage("");
    try { const r=await fetch("/api/admin/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password})});const data=await r.json();if(!r.ok) throw Error(data.error); setOperation({ label: "Loading your workspace…" }); const response=await fetch("/api/admin/content");if(!response.ok) throw Error("Could not load the studio.");setContent(await response.json());setPassword(""); }
    catch(e) {setMessage((e as Error).message);}finally{setOperation(null);}
  }
  async function save(publish?: PublishScope) {
    const input = content?.whatsappNumber?.trim() || "";
    const whatsappNumber = normalizeWhatsAppNumber(input);
    if (input && !whatsappNumber) {
      setSection("Contact settings");
      setContactExpanded(true);
      setMessage("Enter a WhatsApp number with the country code, using 8 to 15 digits.");
      return;
    }
    const invalidSocial = socialPlatforms.find(({ key, domain }) => {
      const value = content?.socialProfiles?.[key]?.trim();
      return value && !validSocialProfile(value, domain);
    });
    if (invalidSocial) {
      setSection("Contact settings");
      setSocialExpanded(true);
      setMessage(`Enter an HTTPS link on ${invalidSocial.domain} or leave ${invalidSocial.label} blank.`);
      return;
    }
    const socialProfiles = Object.fromEntries(socialPlatforms.map(({ key }) =>
      [key, content?.socialProfiles?.[key]?.trim() ?? ""]));
    setOperation({ label: publish ? "Publishing changes…" : "Saving draft…" });setMessage("");
    try {
      const response = await fetch("/api/admin/content", { method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: { ...content, whatsappNumber, socialProfiles }, publish }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setContent(current => current ? { ...current, whatsappNumber, socialProfiles } : current);
      setDirty(false);
      if (publish) refreshHistory(revision => revision + 1);
      setMessage(publish === "all" ? "All changes published." : publish
        ? `${publishOptions[publish]} published. Edits in other sections are saved in the draft.`
        : "Draft saved. You can now preview or publish it.");
      return true;
    } catch (error) {
      setMessage((error as Error).message);
      return false;
    } finally { setOperation(null); }
  }

  async function restore(version: StudioVersion) {
    setOperation({ label: "Restoring the live website…" });
    setMessage("");
    try {
      const response = await fetch("/api/admin/history", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: version.id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      refreshHistory(revision => revision + 1);
      setMessage("Version restored to the live website. Your draft is still available.");
    } catch (error) {
      setMessage((error as Error).message);
    } finally { setOperation(null); }
  }
  async function upload(file: File, done: (src: string) => void, expectVideo = false) {
    const video = file.type === "video/mp4" || /\.mp4$/i.test(file.name);
    if (expectVideo && !video) {
      setMessage("Choose an MP4 video. Export MOV files to MP4 first.");
      return;
    }
    if (!file.size || file.size > (video ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES)) {
      setMessage(video ? "Choose an MP4 between 1 byte and 500 MB." : "Choose a photo between 1 byte and 50 MB.");
      return;
    }
    const label = video ? "Uploading video…" : "Uploading photo…";
    setOperation({ label, progress: null });
    setMessage("");
    try {
      const form = new FormData();
      if (!video) form.set("file", file);
      const src = await new Promise<string>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", "/api/admin/upload");
        request.responseType = "json";
        if (video) request.setRequestHeader("Content-Type", "video/mp4");
        request.upload.addEventListener("progress", event => {
          if (event.lengthComputable && event.total > 0) {
            setOperation({ label, progress: Math.min(100, Math.round(event.loaded / event.total * 100)) });
          }
        });
        request.upload.addEventListener("load", () => setOperation({ label: "Processing file…" }));
        request.addEventListener("load", () => {
          const result = request.response;
          if (request.status >= 200 && request.status < 300 && typeof result?.src === "string") {
            resolve(result.src);
            return;
          }
          const fallback = request.status === 413
            ? "This host rejected the upload because the file is too large."
            : "The upload failed. Try again.";
          reject(new Error(result?.error || fallback));
        });
        request.addEventListener("error", () => reject(new Error("Connection interrupted. Try the upload again.")));
        request.addEventListener("abort", () => reject(new Error("Upload stopped.")));
        request.send(video ? file : form);
      });
      setUploads(previous => [src, ...previous]);
      done(src);
      setMessage("Uploaded. Save your draft or publish to use it on the website.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The upload failed. Try again.");
    } finally {
      setOperation(null);
    }
  }
  function update<K extends keyof StudioContent>(key: K, value: StudioContent[K]) {
    setContent(current => current ? { ...current, [key]: value } : current);
    setDirty(true);
  }

  function updateProject(index: number, change: (project: Project) => Project) {
    setContent(current => current ? {
      ...current, projects: current.projects.map((project, position) => position === index ? change(project) : project),
    } : current);
    setDirty(true);
  }

  function uploadField(label: string, value: string, onChange: (src: string) => void, video = false) {
    return <div className="admin-field">
      <span>{label}</span>
      <div className="admin-media-input">
        <input aria-label={label} value={value} onChange={event => onChange(event.target.value)} placeholder="Choose a file or paste its media path" />
        <label className="admin-upload">Upload
          <input type="file" aria-label={`Upload ${label.toLowerCase()}`} accept={video ? "video/mp4,.mp4" : "image/jpeg,image/png,image/webp"}
            disabled={busy} onChange={event => {
              const file = event.target.files?.[0];
              if (file) void upload(file, onChange, video);
              event.target.value = "";
            }} />
        </label>
      </div>
    </div>;
  }

  async function signOut() {
    setOperation({ label: "Signing out…" });
    setMessage("");
    try {
      const response = await fetch("/api/admin/session", { method: "DELETE" });
      if (!response.ok) throw new Error("Could not sign out. Try again.");
      setContent(null);
      setDirty(false);
      setUploads([]);
      setSelected(null);
      setSection("Overview");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not sign out. Try again.");
    } finally {
      setOperation(null);
    }
  }

  const loading = operation && <AdminLoading label={operation.label} progress={operation.progress} />;
  if (!content) return <>
    <main id="main" className="admin-login" inert={busy} aria-busy={busy}>
      <Link href="/" className="studio-wordmark"><StudioWordmark /></Link>
      <form onSubmit={login}>
        <h1>Studio admin</h1>
        <p>Sign in to manage your studio’s website.</p>
        <label>Admin password
          <input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
        </label>
        <button className="admin-primary" disabled={busy}>Enter studio</button>
        <p role="status">{message}</p>
        <Link href="/">Back to website</Link>
      </form>
    </main>
    {loading}
  </>;

  const draft = content;
  const visibleProjects = draft.projects.filter(project => project.published);
  const assets = new Map<string, { uses: Set<string>; poster?: string }>();
  function addAsset(src: string | undefined, use?: string, poster?: string) {
    if (!src) return;
    const asset = assets.get(src) ?? { uses: new Set<string>() };
    if (use) asset.uses.add(use);
    asset.poster ||= poster || undefined;
    assets.set(src, asset);
  }
  uploads.forEach(src => addAsset(src));
  addAsset(draft.reel, "Homepage reel", draft.reelPoster);
  addAsset(draft.reelPoster, "Homepage poster");
  for (const project of draft.projects) {
    addAsset(project.image, `Cover for ${project.client}`);
    addAsset(project.video?.src, `Film for ${project.client}`, project.image);
    project.gallery?.forEach(photo => addAsset(photo.src, `Gallery for ${project.client}`));
  }

  for (const story of studioStories(draft)) {
    addAsset(story.cover?.src, `Cover for ${story.title}`);
    addAsset(story.feature?.image, `Slideshow for ${story.title}`);
  }
  const team = studioTeam(draft);
  addAsset(team.image, "Team page hero");
  for (const role of team.roles) addAsset(role.image, `Team card for ${role.title}`);

  function changeSection(next: Section) {
    setSection(next);
    setSelected(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function moveProject(index: number, destination: number) {
    const projects = [...draft.projects];
    [projects[index], projects[destination]] = [projects[destination], projects[index]];
    update("projects", projects);
    setSelected(destination);
  }

  function projectRow(project: Project, index: number) {
    function change<K extends keyof Project>(key: K, value: Project[K]) {
      updateProject(index, item => ({ ...item, [key]: value }));
    }
    const galleryCount = project.gallery?.length ?? 0;
    const title = project.client || "Untitled project";
    return <AdminListRow key={index} title={title} description={project.headline} preview={project.image}
      meta={`${project.published ? "Visible after publishing" : "Hidden"} · ${project.video ? "Film and photography" : "Photography"} · ${galleryCount} gallery ${galleryCount === 1 ? "photo" : "photos"}`}
      expanded={selected === index} onToggle={open => setSelected(open ? index : null)}>
      <div className="admin-editor">
        <div>
          {([
            ["client", "Project / client name"], ["slug", "Project URL name"], ["headline", "Project headline"],
            ["alt", "Cover image description"], ["challenge", "The challenge"], ["solution", "Our approach"],
          ] as const).map(([key, label]) => <label className="admin-field" key={key}>
            {label}
            <textarea rows={key === "challenge" || key === "solution" ? 4 : 1} value={project[key]}
              onChange={event => change(key, event.target.value)} />
          </label>)}
          <label className="admin-field">Services (comma separated)
            <input value={project.services.join(", ")} onChange={event => change("services", event.target.value.split(",").map(value => value.trim()))} />
          </label>
          {uploadField("Cover photo", project.image, src => change("image", src))}
          {uploadField("Project film", project.video?.src ?? "", src => change("video", src ? { ...project.video, src } : undefined), true)}
          <label className="admin-checkbox">
            <input type="checkbox" checked={project.published} onChange={event => change("published", event.target.checked)} />
            Visible on the website after publishing
          </label>
          <h3>Project gallery</h3>
          {project.gallery?.map((photo, position) => <div className="admin-gallery-item" key={position}>
            {uploadField(`Photo ${position + 1}`, photo.src, src => updateProject(index, item => ({
              ...item, gallery: item.gallery?.map((entry, i) => i === position ? { ...entry, src } : entry),
            })))}
            <label className="admin-field">Image description
              <input value={photo.alt} onChange={event => {
                const alt = event.target.value;
                updateProject(index, item => ({
                  ...item, gallery: item.gallery?.map((entry, i) => i === position ? { ...entry, alt } : entry),
                }));
              }} />
            </label>
            <button type="button" onClick={() => change("gallery", project.gallery?.filter((_, i) => i !== position))}>Remove photo</button>
          </div>)}
          <button type="button" className="studio-pill" onClick={() => change("gallery", [...(project.gallery ?? []), { src: project.image, alt: "" }])}>Add gallery photo</button>
          <h3>Results and deliverables</h3>
          {project.results.map((result, position) => <div className="admin-gallery-item" key={position}>
            {(["value", "label"] as const).map(key => <label className="admin-field" key={key}>
              {key === "value" ? "Value" : "Label"}
              <input value={result[key]} onChange={event => change("results",
                project.results.map((entry, i) => i === position ? { ...entry, [key]: event.target.value } : entry))} />
            </label>)}
            <button type="button" onClick={() => change("results", project.results.filter((_, i) => i !== position))}>Remove result</button>
          </div>)}
          <button type="button" className="studio-pill" onClick={() => change("results", [...project.results, { value: "", label: "" }])}>Add result</button>
        </div>
        <aside className="admin-row-preview">
          <h3>Project preview</h3>
          {project.image && <AdminMediaPreview key={project.image} src={project.image} alt={project.alt} />}
          <p>{project.headline}</p>
          {project.services.length > 0 && <p>{project.services.join(" · ")}</p>}
          <div className="admin-order">
            <button type="button" className="studio-pill" disabled={index === 0} onClick={() => moveProject(index, index - 1)}>Move earlier</button>
            <button type="button" className="studio-pill" disabled={index === draft.projects.length - 1} onClick={() => moveProject(index, index + 1)}>Move later</button>
          </div>
          <button type="button" className="admin-danger" onClick={() => setConfirmation({
            title: "Remove project from draft?",
            details: `${title} will be removed from this draft. The live site updates when you publish.`,
            action: "Remove project", cancel: "Keep project",
            run: () => {
              update("projects", draft.projects.filter((_, i) => i !== index));
              setSelected(null);
            },
          })}>Remove project</button>
        </aside>
      </div>
    </AdminListRow>;
  }

  return <>
    <main id="main" className="admin-shell" inert={busy} aria-busy={busy}>
      <aside className="admin-sidebar">
        <Link href="/" className="studio-wordmark"><StudioWordmark /></Link>
        <nav aria-label="Admin navigation">
          {navSections.map(label =>
            <button key={label} aria-current={section === label ? "page" : undefined} onClick={() => changeSection(label)}>{label}</button>)}
        </nav>
        <div className="admin-sidebar-foot">
          <Link href="/" target="_blank" rel="noopener">Open website</Link>
          <button type="button" onClick={() => {
            if (dirty) setConfirmation({
              title: "Sign out with unsaved changes?", details: "Changes you haven’t saved will be lost.",
              action: "Sign out", cancel: "Keep editing", run: () => void signOut(),
            });
            else void signOut();
          }}>Sign out</button>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <span>Studio <span className="muted">/ {section}</span></span>
          <div>
            <span className="admin-save-state">{dirty ? "Unsaved changes" : "Draft workspace"}</span>
            <button type="button" disabled={busy} onClick={() => void save()}>Save draft</button>
            <form action="/api/admin/preview" method="post" onSubmit={async event => {
              if (!dirty) return;
              event.preventDefault();
              const form = event.currentTarget;
              if (await save()) form.submit();
            }}>
              <button type="submit" disabled={busy}>{dirty ? "Save & preview" : "Preview draft"}</button>
            </form>
            <button type="button" className="admin-primary" disabled={busy} onClick={() => {
              setPublishScope(defaultScope[section] ?? "all");
              setConfirmation({
                title: "Publish changes?",
                details: "Choose what to update on the live website. All edits are saved in the draft.",
                action: "Publish now", cancel: "Keep editing", chooseScope: true, run: scope => void save(scope),
              });
            }}>Publish changes</button>
          </div>
        </header>
        <div className="admin-content">
          <div className="admin-page-heading"><h1>{section}</h1></div>
          <p className="admin-status" role="status">{message}</p>

          {section === "Overview" && <>
            <div className="admin-stats">
              <div><span>Projects</span><strong>{draft.projects.length}</strong><small>In your workspace</small></div>
              <div><span>Visible projects</span><strong>{visibleProjects.length}</strong><small>Included when you publish</small></div>
              <div><span>Media files</span><strong>{assets.size}</strong><small>{libraryStatus === "loading" ? "Loading library…" : "In your workspace"}</small></div>
            </div>
            <div className="admin-section-title"><h2>Projects</h2><button onClick={() => changeSection("Projects")}>All projects</button></div>
            {draft.projects.length ? <ul className="admin-list">{draft.projects.slice(0, 3).map(projectRow)}</ul> : <p>No projects yet.</p>}
          </>}

          {section === "Pages" && <ul className="admin-list">
            <AdminListRow title="Homepage" description={draft.headline} meta="Editable in the CMS" preview={draft.reelPoster}>
              <div className="admin-editor">
                <div>
                  {([
                    ["headline", "Main headline"], ["introduction", "Studio introduction"],
                    ["programsTitle", "Services heading"], ["projectsTitle", "Case Studies heading"],
                    ["storiesTitle", "Stories heading"],
                  ] as const).map(([key, label]) => <label className="admin-field" key={key}>
                    {label}
                    <textarea rows={key === "introduction" ? 3 : 2} value={draft[key] ?? ""}
                      onChange={event => update(key, event.target.value)} />
                  </label>)}
                  {uploadField("Homepage reel poster", draft.reelPoster, src => update("reelPoster", src))}
                  {uploadField("Homepage reel (MP4)", draft.reel, src => update("reel", src), true)}
                </div>
                <aside className="admin-row-preview">
                  <h3>Homepage preview</h3>
                  <strong>{draft.headline}</strong>
                  <p>{draft.introduction}</p>
                  {(draft.reel || draft.reelPoster) && <AdminMediaPreview key={draft.reel || draft.reelPoster}
                    src={draft.reel || draft.reelPoster} poster={draft.reelPoster} alt="Homepage poster" />}
                </aside>
              </div>
            </AdminListRow>
            {pageSummaries.map(page => pageInDraft(page, draft)).map(page => <AdminListRow key={page.href} title={page.title} description={page.description}
              meta={page.href === "/work" ? `${visibleProjects.length} visible projects · Managed under Projects` : pageEditors[page.href] ? `Editable under ${pageEditors[page.href]}` : "Page overview"}
              preview={page.href === "/work" ? visibleProjects[0]?.image : page.preview}>
              {page.preview && <AdminMediaPreview src={page.preview} alt={`${page.title} artwork`} />}
              <p>{page.href === "/work" ? draft.projectsTitle : page.details || page.description}</p>
              {page.href === "/work" && visibleProjects.length > 0 && <ul className="admin-list-facts">
                {visibleProjects.map(project => <li key={project.slug}>{project.client}</li>)}
              </ul>}
              {pageEditors[page.href] && <button type="button" className="studio-pill" onClick={() => changeSection(pageEditors[page.href])}>Edit {page.title.toLowerCase()}</button>}
              <Link className="studio-pill" href={page.href} target="_blank" rel="noopener">Open page ↗</Link>
            </AdminListRow>)}
          </ul>}

          {catalogSections.some(item => item === section) &&
            <StudioAdminCatalog key={section} section={section as CatalogSection} content={draft}
              update={update} media={uploadField} remove={(title, run) => setConfirmation({
                title: "Remove this item?", details: `“${title}” will be removed from the draft. Publish this section to update the website.`,
                action: "Remove item", cancel: "Keep item", run,
              })} />}

          {section === "Version history" && <>
            <p>Restore the website to how it looked before a publish or restore. Your draft stays available.</p>
            {historyState === "loading" && <p role="status">Loading versions…</p>}
            {historyState === "error" && <p role="status">Could not load versions. <button type="button" className="studio-pill" onClick={() => refreshHistory(value => value + 1)}>Retry</button></p>}
            {historyState === "ready" && (versions.length ? <ul className="admin-list">
              {versions.map(version => <AdminListRow key={version.id} title={new Date(version.savedAt).toLocaleString()}
                meta={version.action === "restore" ? "Before a restore" : `Before publishing ${publishOptions[version.action].toLowerCase()}`}>
                <button type="button" className="studio-pill" onClick={() => setConfirmation({
                  title: "Restore this version?", details: "This replaces the live content across the website. Your draft stays available.",
                  action: "Restore live website", cancel: "Keep current version", run: () => void restore(version),
                })}>Restore this version</button>
              </AdminListRow>)}
            </ul> : <p>Versions will appear here after you publish changes.</p>)}
          </>}

          {section === "Projects" && <>
            <div className="admin-section-title">
              <h2>{draft.projects.length} {draft.projects.length === 1 ? "project" : "projects"}</h2>
              <button className="admin-primary" onClick={() => {
                update("projects", [...draft.projects, {
                  slug: `new-project-${Date.now()}`, client: "Untitled project", headline: "", image: "/work/form.webp",
                  alt: "", services: [], challenge: "", solution: "", results: [], published: false,
                }]);
                setSelected(draft.projects.length);
              }}>Add project</button>
            </div>
            {draft.projects.length ? <ul className="admin-list">{draft.projects.map(projectRow)}</ul> : <p>No projects yet.</p>}
          </>}

          {section === "Media library" && <>
            <div className="admin-section-title">
              <div><h2>Photos and videos</h2><p>Photos up to 50 MB · MP4 up to 500 MB</p></div>
              <label className="admin-upload admin-primary">Upload file
                <input type="file" aria-label="Upload file" accept="image/jpeg,image/png,image/webp,video/mp4,.mp4" disabled={busy}
                  onChange={event => {
                    const file = event.target.files?.[0];
                    if (file) void upload(file, () => {});
                    event.target.value = "";
                  }} />
              </label>
            </div>
            {libraryStatus === "loading" && <p role="status">Loading uploaded files…</p>}
            {libraryStatus === "error" && <p role="status">Uploaded files couldn’t be loaded. Reload to try again.</p>}
            <ul className="admin-list">
              {[...assets].map(([src, { uses, poster }]) => {
                const name = src.split("/").pop() || src;
                const video = /\.mp4$/i.test(src);
                const references = [...uses];
                return <AdminListRow key={src} title={references[0] ?? name}
                  preview={video ? poster : src} description={references.length ? name : undefined}
                  meta={`${video ? "MP4 video" : "Photo"} · ${references.length ? `Used in ${references.length} ${references.length === 1 ? "place" : "places"}` : "Unused in this draft"}`}>
                  <AdminMediaPreview src={src} poster={poster} alt={references[0] ?? name} />
                  {references.length > 0 && <ul className="admin-list-facts">{references.map(use => <li key={use}>{use}</li>)}</ul>}
                  <label className="admin-field">Media path
                    <input readOnly value={src} onFocus={event => event.target.select()} />
                  </label>
                  <button className="studio-pill" type="button" onClick={async () => {
                    try { await navigator.clipboard.writeText(src); setMessage("Media path copied."); }
                    catch { setMessage("Select the path above and copy it."); }
                  }}>Copy path</button>
                </AdminListRow>;
              })}
            </ul>
          </>}

          {section === "Contact settings" && <ul className="admin-list">
            <AdminListRow title="WhatsApp" meta="Project enquiries" description={draft.whatsappNumber || "Uses the configured default number"}
              expanded={contactExpanded} onToggle={setContactExpanded}>
              <label className="admin-field">WhatsApp number
                <input type="tel" inputMode="tel" autoComplete="tel" maxLength={32}
                  placeholder={`+${demoWhatsAppNumber}`} value={draft.whatsappNumber ?? ""}
                  onChange={event => update("whatsappNumber", event.target.value)} />
              </label>
              <p>Include the country code. Publish changes to update the tier buttons and contact page.</p>
            </AdminListRow>
            <AdminListRow title="Social links" meta="Website footer" description="Instagram, TikTok and Facebook"
              expanded={socialExpanded} onToggle={setSocialExpanded}>
              {socialPlatforms.map(({ key, label, domain }) => <label className="admin-field" key={key}>
                {label} URL
                <input type="url" maxLength={500} placeholder={`https://www.${domain}/`}
                  value={draft.socialProfiles?.[key] ?? ""}
                  onChange={event => update("socialProfiles", { ...draft.socialProfiles, [key]: event.target.value })} />
              </label>)}
              <p>Leave a field blank to link to the platform’s homepage. Publish changes to update the footer.</p>
            </AdminListRow>
          </ul>}
        </div>
      </div>
    </main>
    <dialog className="admin-confirm" ref={confirmDialog} aria-labelledby="admin-confirm-title" aria-describedby="admin-confirm-details"
      onClose={() => setConfirmation(null)}>
      {confirmation && <>
        <h2 id="admin-confirm-title">{confirmation.title}</h2>
        <p id="admin-confirm-details">{confirmation.details}</p>
        {confirmation.chooseScope && <label className="admin-field">What to publish
          <select value={publishScope} onChange={event => setPublishScope(event.target.value as PublishScope)}>
            {Object.entries(publishOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>}
        <div className="admin-confirm-actions">
          <button type="button" className="studio-pill" autoFocus onClick={() => confirmDialog.current?.close()}>{confirmation.cancel}</button>
          <button type="button" className="admin-primary" onClick={() => {
            confirmDialog.current?.close();
            confirmation.run(publishScope);
          }}>{confirmation.action}</button>
        </div>
      </>}
    </dialog>
    {loading}
  </>;
}
