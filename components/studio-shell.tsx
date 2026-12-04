"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { StudioWordmark } from "./studio-wordmark";
import { studioNavigation } from "@/content/studio-home";
import { AnalyticsPreferences } from "./analytics";

export function StudioShell({ children, sheet, socials }: {
  children: React.ReactNode;
  sheet?: React.ReactNode;
  socials: { label: string; url: string }[];
}) {
  const pathname = usePathname();
  const isStoryDetail = pathname.startsWith("/blog/") && !pathname.startsWith("/blog/topic/");
  const dark = pathname === "/work" || pathname === "/team";
  const lastBasePath = useRef(isStoryDetail ? "/blog" : pathname);
  if (!isStoryDetail) {
    lastBasePath.current = pathname;
  }
  const routeKey = isStoryDetail ? lastBasePath.current : pathname;
  const menu = useRef<HTMLDialogElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const footerNav = studioNavigation.slice(0, 3);
  const hasActiveFooterLink = footerNav.some(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
  const standalone = pathname === "/admin" || pathname.startsWith("/admin/");
  useEffect(() => {
    const node = footer.current;
    if (standalone || !node) return;
    const observer = new IntersectionObserver(([entry]) => {
      entry.target.toggleAttribute("data-in-view", entry.isIntersecting);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [standalone]);
  useEffect(() => {
    const node = header.current;
    if (standalone || !node) return;
    let frame = 0;
    let previous = Math.max(0, window.scrollY);
    let distance = 0;
    let scrolled = previous > 12;
    let hidden = false;
    node.dataset.scrolled = String(scrolled);
    node.dataset.hidden = "false";
    function update() {
      frame = 0;
      const top = Math.max(0, window.scrollY);
      const delta = top - previous;
      previous = top;
      if (delta && Math.sign(delta) !== Math.sign(distance)) distance = 0;
      distance += delta;
      const nextScrolled = scrolled ? top > 6 : top > 12;
      const nextHidden = top > 100 && (hidden ? distance > -12 : distance >= 18);
      if (nextScrolled !== scrolled) node!.dataset.scrolled = String(scrolled = nextScrolled);
      if (nextHidden !== hidden) {
        node!.dataset.hidden = String(hidden = nextHidden);
        distance = 0;
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, [standalone, pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [menuOpen]);

  if (standalone) return <>{children}</>;
  function close() { menu.current?.close(); setMenuOpen(false); }
  return <>
    <div className="studio-stage">
      <div className="studio-header-shell" ref={header} data-scrolled="false" data-hidden="false">
        <header className="studio-header">
          <Link className="studio-wordmark" href="/"><StudioWordmark inverse={dark} /></Link>
          <button aria-label="Open navigation" aria-expanded={menuOpen} aria-controls="studio-navigation"
            onClick={() => { menu.current?.showModal(); setMenuOpen(true); }}>
            <span className="menu-lines" aria-hidden="true" />
          </button>
        </header>
      </div>
      <div className="studio-route" data-theme={dark ? "dark" : undefined} key={routeKey}>{children}</div>
      <footer className="studio-footer" id="studio-contact" ref={footer}>
        <div className="studio-footer-panel">
          <div className="studio-footer-center">
            <nav aria-label="Footer navigation" data-has-active={hasActiveFooterLink}>{footerNav.map(({ label, href }) =>
              <Link key={href} href={href} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}>{label}</Link>
            )}</nav>
            <div className="studio-footer-actions">
              <Link className="studio-footer-primary" href="/packages">Start a project</Link>
              <Link href="/team">Team</Link>
            </div>
          </div>
          <div className="studio-footer-base">
            <Link className="studio-footer-logo" href="/"><StudioWordmark inverse /></Link>
            <div>{socials.map(({ label, url }) => <a key={label} href={url}>{label}</a>)}
              <AnalyticsPreferences /></div>
          </div>
        </div>
      </footer>
    </div>
    <dialog className="studio-menu" id="studio-navigation" ref={menu} onClose={close} aria-label="Navigation">
      <div className="studio-header">
        <Link className="studio-wordmark" href="/" onClick={close}><StudioWordmark inverse /></Link>
        <button onClick={close} aria-label="Close navigation">×</button>
      </div>
      <nav aria-label="Main navigation">{studioNavigation.map(({ label, href }) =>
        <Link href={href} key={href} onClick={close} aria-current={pathname === href ? "page" : undefined}>{label}</Link>
      )}</nav>
      <div className="studio-menu-secondary">
        <Link className="studio-pill" href="/packages" onClick={close}>Start a project</Link>
        <Link href="/team" onClick={close}>Team</Link>
      </div>
    </dialog>
    {sheet}
  </>;
}
