"use client";
import Link from "next/link";
import { StudioWordmark } from "./studio-wordmark";
import { useEffect, useMemo, useRef, useState } from "react";
import { AdminListRow, AdminMediaPreview, type AdminPageSummary } from "./studio-admin-list";
import { AdminMediaPicker, AdminMediaUpload, type MediaAsset, type MediaSelection, type UploadResult } from "./studio-admin-upload";
import { AdminLoading } from "./studio-admin-loading";
import { StudioAdminAnalytics } from "./studio-admin-analytics";
import { StudioAdminSecurity } from "./studio-admin-security";
import { startAuthentication, WebAuthnError } from "@simplewebauthn/browser";
import { uploadMedia } from "@/lib/cms/upload-client";
import { MAX_PHOTO_BYTES, MAX_VIDEO_BYTES } from "@/lib/cms/upload-limits";
import { demoWhatsAppNumber, normalizeWhatsAppNumber } from "@/lib/whatsapp";
import { socialPlatforms, validSocialProfile } from "@/lib/social-links";
import { catalogSections, StudioAdminCatalog, type CatalogSection } from "./studio-admin-catalog";
import { studioPackages, studioServices, studioStories, studioTeam } from "@/lib/cms/catalog";
import { pendingPublishSections, publishOptions, type PublishScope } from "@/lib/cms/sections";
import type { StudioVersion } from "@/lib/cms/publishing";
import type { readWorkspace } from "@/lib/cms/store";
import type { Project, StudioContent } from "@/lib/cms/model";
const navSections = ["Overview", "Pages", "Projects", ...catalogSections, "Media library", "Contact settings", "Version history", "Security"] as const;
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
type Workspace = Awaited<ReturnType<typeof readWorkspace>>;

export function StudioAdmin({ initial, pageSummaries }: { initial: Workspace | null; pageSummaries: AdminPageSummary[] }) {
  const [workspace, setWorkspace] = useState(initial);
  const [content,setContent] = useState(initial?.draft ?? null);
  const pendingSections = useMemo(() => workspace ? pendingPublishSections(workspace.published, workspace.draft) : [], [workspace]);
  const [section,setSection] = useState<Section>("Overview");
  const [search, setSearch] = useState("");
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
  const [username, setUsername] = useState("");
  const [password,setPassword] = useState("");
  const [loginStep, setLoginStep] = useState<"password" | "code">("password");
  const [code, setCode] = useState("");
  const [hasTotp, setHasTotp] = useState(true);
  const [message,setMessage] = useState("");
  const [operation, setOperation] = useState<{ label: string; progress?: number | null } | null>(null);
  const busy = operation !== null;
  const [libraryStatus, setLibraryStatus] = useState<"loading" | "ready" | "error">("loading");
  const [mediaSelection, setMediaSelection] = useState<MediaSelection | null>(null);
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
  async function enterStudio() {
    setOperation({ label: "Loading your workspace…" });
    const response = await fetch("/api/admin/content?workspace");
    if (!response.ok) throw new Error("Could not load the studio.");
    const loaded: Workspace = await response.json();
    setWorkspace(loaded);
    setContent(loaded.draft);
    setPassword("");
    setCode("");
    setLoginStep("password");
  }
  async function login(e:React.FormEvent) {
    e.preventDefault();setOperation({ label: "Signing in…" });setMessage("");
    try {
      const session = await fetch("/api/admin/session", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: username.trim(), password }),
      });
      const result = await session.json();
      if (!session.ok) throw new Error(result.error);
      if (result.mfa) {
        setHasTotp(result.totp);
        setPassword("");
        setLoginStep("code");
        return;
      }
      await enterStudio();
    }
    catch(e) {setMessage((e as Error).message);}finally{setOperation(null);}
  }
  async function verifyCode(e: React.FormEvent) {
    e.preventDefault(); setOperation({ label: "Checking your code…" }); setMessage("");
    try {
      const response = await fetch("/api/admin/session/code", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: code.trim() }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 401 && /timed out/.test(result.error)) setLoginStep("password");
        throw new Error(result.error);
      }
      await enterStudio();
      if (result.usedRecoveryCode) {
        setSection("Security");
        setMessage("You signed in with a recovery code, which is now used up. Check how many you have left.");
      }
    } catch (e) { setMessage((e as Error).message); } finally { setOperation(null); }
  }
  async function passkeyLogin() {
    setOperation({ label: "Waiting for your passkey…" }); setMessage("");
    const post = (body: object) => fetch("/api/admin/session/passkey", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    try {
      const options = await post({});
      const optionsJSON = await options.json();
      if (!options.ok) throw new Error(optionsJSON.error);
      const response = await startAuthentication({ optionsJSON });
      const verified = await post({ response });
      if (!verified.ok) throw new Error((await verified.json()).error);
      await enterStudio();
    } catch (e) {
      const cancelled = e instanceof WebAuthnError || (e as Error).name === "NotAllowedError";
      setMessage(cancelled ? "Passkey sign-in was cancelled." : (e as Error).message);
    } finally { setOperation(null); }
  }
  async function save(publish?: PublishScope) {
    if (!content || !workspace || busy) return false;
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
    const nextDraft = { ...content, whatsappNumber, socialProfiles };
    setOperation({ label: publish ? "Publishing changes…" : "Saving draft…" });setMessage("");
    try {
      const response = await fetch("/api/admin/content", { method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: nextDraft, publish, revision: workspace.revision }) });
      const data = await response.json();
      if (data.revision) {
        setWorkspace({ draft: nextDraft, published: data.published ?? workspace.published, revision: data.revision });
        setContent(nextDraft);
        setDirty(false);
      }
      if (!response.ok) throw new Error(data.error);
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
      setWorkspace(current => current ? { ...current, published: data.published } : current);
      refreshHistory(revision => revision + 1);
      setMessage("Version restored to the live website. Your draft is still available.");
    } catch (error) {
      setMessage((error as Error).message);
    } finally { setOperation(null); }
  }
  async function upload(file: File, done?: (src: string) => void, expectVideo = false): Promise<UploadResult> {
    const video = file.type === "video/mp4" || /\.mp4$/i.test(file.name);
    if (expectVideo && !video) {
      return { tone: "error", message: "Choose an MP4 video. Export MOV files to MP4 first." };
    }
    if (!file.size || file.size > (video ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES)) {
      return { tone: "error", message: video
        ? "Choose an MP4 smaller than 500 MB."
        : "Choose a photo smaller than 50 MB." };
    }
    const label = video ? "Uploading video…" : "Uploading photo…";
    setOperation({ label: video ? "Preparing video upload…" : label, progress: null });
    setMessage("");
    try {
      const source = await uploadMedia(file, video, {
        progress: percent => setOperation({ label, progress: percent }),
        processing: () => setOperation({ label: "Processing file…" }),
      });
      setUploads(previous => [source, ...previous]);
      done?.(source);
      return { tone: "success", message: done
        ? "Uploaded. Save your draft or publish to use it on the website."
        : "Uploaded to the media library." };
    } catch (error) {
      return { tone: "error", message: error instanceof Error ? error.message : "The upload failed. Try again." };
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
    return <AdminMediaUpload label={label} value={value} onChange={onChange} video={video} disabled={busy}
      onUpload={file => upload(file, onChange, video)}
      onBrowse={() => setMediaSelection({ label, value, video, select: onChange })} />;
  }

  async function signOut() {
    setOperation({ label: "Signing out…" });
    setMessage("");
    try {
      const response = await fetch("/api/admin/session", { method: "DELETE" });
      if (!response.ok) throw new Error("Could not sign out. Try again.");
      setContent(null);
      setWorkspace(null);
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
      {loginStep === "password" ? <form onSubmit={login}>
        <h1>Studio admin</h1>
        <p>Sign in to manage your studio’s website.</p>
        <button type="button" className="admin-primary" disabled={busy} onClick={() => void passkeyLogin()}>Sign in with a passkey</button>
        <p className="admin-login-divider"><span>or use your password</span></p>
        <label>Username
          <input name="username" autoComplete="username" autoCapitalize="none" required value={username} onChange={event => setUsername(event.target.value)} />
        </label>
        <label>Admin password
          <input name="password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
        </label>
        <button className="admin-secondary" disabled={busy}>Continue</button>
        <p role="status">{message}</p>
        <Link href="/">Back to website</Link>
      </form> : <form onSubmit={verifyCode}>
        <h1>One more step</h1>
        <p>{hasTotp
          ? "Enter the 6-digit code from your authenticator app, or one of your recovery codes."
          : "Enter one of your recovery codes, or go back and sign in with your passkey."}</p>
        <label>{hasTotp ? "Code" : "Recovery code"}
          <input name="code" autoComplete="one-time-code" inputMode={hasTotp ? "numeric" : "text"} autoCapitalize="none" spellCheck={false}
            required autoFocus maxLength={40} value={code} onChange={event => setCode(event.target.value)} />
        </label>
        <button className="admin-primary" disabled={busy}>Verify and enter</button>
        <p role="status">{message}</p>
        <button type="button" className="admin-text-button" onClick={() => { setLoginStep("password"); setCode(""); setMessage(""); }}>Start over</button>
      </form>}
    </main>
    {loading}
  </>;

  const draft = content;
  const visibleProjects = draft.projects.filter(project => project.published);
  const assets = new Map<string, MediaAsset>();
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
    setSearch("");
    setSelected(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  const searchTerm = search.trim().toLowerCase();
  const matchingProjects = draft.projects.map((project, index) => ({ project, index })).filter(({ project }) =>
    [project.client, project.slug, project.headline, ...project.services].some(value => value.toLowerCase().includes(searchTerm)));
  const matchingAssets = [...assets].filter(([src, asset]) =>
    [src, ...asset.uses].some(value => value.toLowerCase().includes(searchTerm)));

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
              ...item, gallery: item.gallery?.map((entry, i) => i === position ? { src, alt: entry.alt } : entry),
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
        <label className="admin-field admin-section-picker">
          Workspace section
          <select value={section} onChange={event => changeSection(event.target.value as Section)}>
            {navSections.map(label => <option key={label}>{label}</option>)}
          </select>
        </label>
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
            <span className="admin-save-state" data-dirty={dirty}>
              {dirty ? "Unsaved changes" : pendingSections.length ? "Saved · Unpublished changes" : "Up to date"}
            </span>
            {dirty && <button type="button" onClick={() => setConfirmation({
              title: "Revert unsaved edits?", details: "This reloads the last saved draft.",
              action: "Revert edits", cancel: "Keep editing", run: () => {
                setContent(workspace?.draft ?? null);
                setSelected(null);
                setDirty(false);
                setMessage("Last saved draft restored.");
              },
            })}>Revert edits</button>}
            <button type="button" disabled={busy || !dirty} onClick={() => void save()}>Save draft</button>
            <form action="/api/admin/preview" method="post" onSubmit={async event => {
              if (!dirty) return;
              event.preventDefault();
              const form = event.currentTarget;
              if (await save()) form.submit();
            }}>
              <input type="hidden" name="scope" value={defaultScope[section] ?? "all"} />
              <button type="submit" disabled={busy}>{dirty ? "Save & preview" : "Preview draft"}</button>
            </form>
            <button type="button" className="admin-primary" disabled={busy || (!dirty && !pendingSections.length)} onClick={() => {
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
          {pendingSections.length > 0 && <p className="admin-publish-summary">
            Saved draft awaiting publication · {pendingSections.map(scope => publishOptions[scope]).join(", ")}
          </p>}

          {section === "Overview" && <>
            <StudioAdminAnalytics />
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

          {section === "Security" && <StudioAdminSecurity confirm={(title, details, action, run) =>
            setConfirmation({ title, details, action, cancel: "Cancel", run })} />}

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
                setSearch("");
                update("projects", [...draft.projects, {
                  slug: `new-project-${Date.now()}`, client: "Untitled project", headline: "", image: "/work/form.webp",
                  alt: "", services: [], challenge: "", solution: "", results: [], published: false,
                }]);
                setSelected(draft.projects.length);
              }}>Add project</button>
            </div>
            {draft.projects.length > 0 && <label className="admin-field admin-list-search">Search projects
              <input type="search" value={search} onChange={event => setSearch(event.target.value)} />
            </label>}
            {matchingProjects.length
              ? <ul className="admin-list">{matchingProjects.map(({ project, index }) => projectRow(project, index))}</ul>
              : <p>{searchTerm ? "No projects match your search." : "No projects yet."}</p>}
          </>}

          {section === "Media library" && <>
            <div className="admin-section-title">
              <div><h2>Photos and videos</h2><p>Photos up to 50 MB · MP4 up to 500 MB</p></div>
              <AdminMediaUpload label="Upload file" disabled={busy} onUpload={upload} />
            </div>
            {libraryStatus === "loading" && <p role="status">Loading uploaded files…</p>}
            {libraryStatus === "error" && <p role="status">Uploaded files couldn’t be loaded. Reload to try again.</p>}
            <label className="admin-field admin-list-search">Search media by filename or where it’s used
              <input type="search" value={search} onChange={event => setSearch(event.target.value)} />
            </label>
            {searchTerm && matchingAssets.length === 0 && <p>No media match your search.</p>}
            <ul className="admin-list">
              {matchingAssets.map(([src, { uses, poster }]) => {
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
            <AdminListRow title="WhatsApp and calls" meta="Project enquiries" description={draft.whatsappNumber || "Uses the configured default number"}
              expanded={contactExpanded} onToggle={setContactExpanded}>
              <label className="admin-field">WhatsApp number
                <input type="tel" inputMode="tel" autoComplete="tel" maxLength={32}
                  placeholder={`+${demoWhatsAppNumber}`} value={draft.whatsappNumber ?? ""}
                  onChange={event => update("whatsappNumber", event.target.value)} />
              </label>
              <p>Include the country code. Publish changes to update the WhatsApp and call links on Contact and Packages.</p>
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
    {mediaSelection && <AdminMediaPicker assets={assets} selection={mediaSelection} status={libraryStatus}
      onClose={() => setMediaSelection(null)} />}
    {loading}
  </>;
}
