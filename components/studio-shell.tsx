"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { StudioWordmark } from "./studio-wordmark";
import { studioNavigation } from "@/content/studio-home";
import { AnalyticsPreferences } from "./analytics";
import { site } from "@/content/site";

export function StudioShell({ children, contactTitle }: {
  children: React.ReactNode; contactTitle: string;
}) {
  const pathname = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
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
    <div className="studio-header-shell" ref={header} data-scrolled="false" data-hidden="false">
      <header className="studio-header">
        <Link className="studio-wordmark" href="/"><StudioWordmark /></Link>
        <button aria-label="Open navigation" aria-expanded={menuOpen} aria-controls="studio-navigation"
          onClick={() => { menu.current?.showModal(); setMenuOpen(true); }}>
          <span className="menu-lines" aria-hidden="true" />
        </button>
      </header>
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
    <div className="studio-route" key={pathname}>{children}</div>
    <footer className="studio-footer" id="studio-contact" ref={footer}>
      <div className="studio-footer-panel">
        <div className="studio-footer-center">
          <nav aria-label="Footer navigation">{studioNavigation.slice(0, 3).map(({ label, href }) => <Link key={href} href={href}>{label}</Link>)}</nav>
          <div className="studio-footer-actions">
            <Link className="studio-footer-primary" href="/packages">Start a project</Link>
            <Link href="/team">Team</Link>
          </div>
        </div>
        <div className="studio-footer-base">
          <div><Link className="studio-footer-logo" href="/"><StudioWordmark inverse /></Link><p>{contactTitle}</p></div>
          <div>{site.contact.socials.map(({ label, url }) => <a key={url} href={url}>{label}</a>)}
            <Link href="/privacy">Privacy</Link><AnalyticsPreferences /></div>
        </div>
      </div>
    </footer>
  </>;
}
