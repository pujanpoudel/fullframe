"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { StudioWordmark } from "./studio-wordmark";
import { studioNavigation } from "@/content/studio-home";
import { AnalyticsPreferences } from "./analytics";
import { StudioReveal } from "./studio-reveal";
import { track } from "@/lib/analytics";
import { formatPhoneNumber, whatsappLink } from "@/lib/whatsapp";

function FooterEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2400);
    return () => clearTimeout(timer);
  }, [copied]);
  return <button type="button" className="studio-footer-email" aria-label={copied ? "Email copied" : `Copy ${email}`}
    onClick={async () => {
      try {
        await navigator.clipboard.writeText(email);
        setCopied(true);
      } catch {
        window.location.href = `mailto:${email}`;
      }
    }}>
    <span aria-live="polite">{copied ? "Email copied" : email}</span>
  </button>;
}

export function StudioShell({ children, socials, featured, invitation, email, phone }: {
  children: React.ReactNode;
  invitation: string;
  email: string;
  phone: string;
  socials: { label: string; url: string }[];
  featured: { slug: string; title: string; image: string; alt: string }[];
}) {
  const pathname = usePathname();
  const isStoryDetail = pathname.startsWith("/blog/") && !pathname.startsWith("/blog/topic/");
  const dark = pathname === "/work" || pathname === "/team";
  const lastBasePath = useRef(isStoryDetail ? "/blog" : pathname);
  if (!isStoryDetail) {
    lastBasePath.current = pathname;
  }
  const routeKey = isStoryDetail ? lastBasePath.current : pathname;
  const stage = useRef<HTMLDivElement>(null);
  const headerBackdrop = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLElement>(null);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const footerNavigation = [...studioNavigation, { href: "/packages", label: "Packages" }, { href: "/team", label: "Team" }];
  const hasActiveFooterLink = footerNavigation.some(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
  const standalone = pathname === "/admin" || pathname.startsWith("/admin/");

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    setHeaderHidden(false);
    if (standalone || menuOpen) return;
    const root = document.documentElement;

    const getScrollTop = () => Math.max(0, Math.min(
      window.scrollY, document.documentElement.scrollHeight - window.innerHeight,
    ));
    let lastScrollTop = getScrollTop();
    let distance = 0;
    let frame = 0;

    function updateHeader() {
      frame = 0;
      // Safari can report a negative page offset during the top bounce.
      root.style.setProperty("--studio-header-pull", `${Math.min(0, window.scrollY)}px`);
      const scrollTop = getScrollTop();
      const delta = scrollTop - lastScrollTop;
      lastScrollTop = scrollTop;
      if (scrollTop <= 16) {
        distance = 0;
        setHeaderHidden(false);
      } else if (delta) {
        distance = Math.sign(delta) === Math.sign(distance) ? distance + delta : delta;
        if (Math.abs(distance) >= 12) {
          setHeaderHidden(distance > 0);
          distance = 0;
        }
      }
    }

    function onScroll() {
      if (!frame) frame = requestAnimationFrame(updateHeader);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      root.style.removeProperty("--studio-header-pull");
    };
  }, [menuOpen, pathname, standalone]);

  useEffect(() => {
    const page = stage.current;
    const backdrop = headerBackdrop.current;
    if (!page || !backdrop || menuOpen) return;

    let frame = 0;
    const updateBackground = () => {
      frame = 0;
      const width = page.clientWidth;
      const hit = document.elementsFromPoint(2, backdrop.offsetHeight / 2).find(element => page.contains(element));
      let surface = hit?.closest("section, main, footer, .collins-case-page, .collins-work-page");
      while (surface && page.contains(surface)) {
        // These page surfaces already share their live theme tokens with the navbar.
        if (surface.matches(".studio-home, .studio-program-directory, .program-page")) break;
        const bounds = surface.getBoundingClientRect();
        if (bounds.width >= width - 1) {
          const color = getComputedStyle(surface).backgroundColor;
          if (color !== "rgba(0, 0, 0, 0)") {
            backdrop.style.setProperty("--studio-header-surface", color);
            return;
          }
        }
        surface = surface.parentElement?.closest("section, main, footer, .collins-case-page, .collins-work-page") ?? null;
      }
      backdrop.style.removeProperty("--studio-header-surface");
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(updateBackground);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
      backdrop.style.removeProperty("--studio-header-surface");
    };
  }, [menuOpen, pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuToggle.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    const node = footer.current;
    if (standalone || !node) return;
    const observer = new IntersectionObserver(([entry]) => {
      entry.target.toggleAttribute("data-in-view", entry.isIntersecting);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [standalone]);

  if (standalone) return <>{children}</>;

  return <>
    <header className="studio-header" data-hidden={headerHidden && !menuOpen}>
      <Link href="/" onClick={() => setMenuOpen(false)}><StudioWordmark inverse /></Link>
      <button
        type="button"
        ref={menuToggle}
        className="studio-menu-btn"
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={menuOpen}
        aria-controls="studio-navigation"
        onClick={() => {
          const panel = menu.current;
          if (!menuOpen && panel && getComputedStyle(panel).visibility === "hidden") {
            panel.scrollTop = 0;
          }
          setMenuOpen(!menuOpen);
        }}
      >
        <svg viewBox="0 0 24 16" aria-hidden="true">
          <path d="M2 4h20M2 12h20" className="studio-menu-bars" />
          <path d="m5 1 14 14M19 1 5 15" className="studio-menu-cross" />
        </svg>
      </button>
    </header>
    <div ref={headerBackdrop} className="studio-header-backdrop" aria-hidden="true" />
    <div ref={stage} className="studio-stage" inert={menuOpen}>
      <div className="studio-route" data-theme={dark ? "dark" : undefined} key={routeKey}>{children}</div>
      <StudioReveal />

      <footer className="studio-footer" id="studio-contact" ref={footer}>
        <div className="studio-footer-panel">
          <div className="studio-footer-center">
            <h2 className="studio-footer-invitation">{invitation}</h2>
            <div className="studio-footer-actions">
              <Link className="studio-footer-primary" href="/contact"
                onClick={() => track("cta_click", { source: "footer_start_project" })}>Start a project</Link>
              {phone
                ? <a className="studio-footer-secondary" href={whatsappLink(phone, "Hi Fullframe Studio! I’d like to start a project.")}
                  target="_blank" rel="noopener noreferrer" onClick={() => track("cta_click", { source: "footer_whatsapp" })}>
                  WhatsApp us</a>
                : !email && <Link className="studio-footer-secondary" href="/packages">See packages</Link>}
              {phone && <a className="studio-footer-secondary" href={`tel:+${phone}`}
                aria-label={`Call ${formatPhoneNumber(phone)}`} title={formatPhoneNumber(phone)}
                onClick={() => track("cta_click", { source: "footer_call" })}>Call directly</a>}
            </div>
            {email && <div className="studio-footer-contact"><FooterEmail email={email} /></div>}
          </div>
          <div className="studio-footer-base">
            <Link className="studio-footer-logo" href="/"><StudioWordmark inverse /></Link>
            <nav aria-label="Footer navigation" data-has-active={hasActiveFooterLink}>{footerNavigation.map(({ label, href }) =>
              <Link key={href} href={href} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}>{label}</Link>
            )}</nav>
            <div>{socials.map(({ label, url }) => <a key={label} href={url} target="_blank" rel="noopener noreferrer">{label}</a>)}
              <AnalyticsPreferences /></div>
          </div>
        </div>
      </footer>
    </div>

    <nav
      ref={menu}
      id="studio-navigation"
      className="studio-menu"
      aria-label="Main navigation"
      data-open={menuOpen}
      inert={!menuOpen}
    >
      <div className="studio-menu-grid">
        <div className="studio-menu-routes">
          {studioNavigation.map(({ href, label }) => (
            <Link href={href} key={href} onClick={() => setMenuOpen(false)}
              aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </div>
        {featured.length > 0 && (
          <section className="studio-menu-stories" aria-labelledby="studio-menu-stories-title">
            <h2 id="studio-menu-stories-title">Featured stories</h2>
            {featured.map(({ slug, title, image, alt }) => (
              <Link href={`/blog/${slug}`} scroll={false} key={slug} onClick={() => setMenuOpen(false)}>
                <img src={image} alt={alt} loading="lazy" />
                <span>{title}</span>
              </Link>
            ))}
          </section>
        )}
        <footer className="studio-menu-footer" aria-label="Menu footer">
          <div className="studio-menu-links">
            <Link className="studio-pill" href="/contact" onClick={() => setMenuOpen(false)}>Start a project</Link>
            <Link href="/packages" onClick={() => setMenuOpen(false)}>Packages</Link>
            <Link href="/team" onClick={() => setMenuOpen(false)}>Team</Link>
          </div>
          {socials.length > 0 && (
            <div className="studio-menu-links">
              {socials.map(({ label, url }) => <a key={label} href={url} target="_blank" rel="noopener noreferrer">{label}</a>)}
            </div>
          )}
        </footer>
      </div>
    </nav>
  </>;
}
