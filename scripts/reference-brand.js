(() => {
  let portfolio;
  let boundHome;
  let cleanupReel = () => {};
  let cleanupShelf = () => {};
  let cleanupStories = () => {};
  let footerObserver;
  let pending = false;
  const projectPath = "/packages";
  const navigation = [
    ["/case-studies", "/work", "Case Studies"],
    ["/programs", "/services", "Services"],
    ["/arts-culture", "/blog", "Stories"],
  ];

  function routeLink(link, href, label, labelElement = link) {
    if (!link) return;
    link.href = href;
    link.dataset.fullframeRoute = href;
    if (labelElement && label && labelElement.textContent.trim() !== label) labelElement.textContent = label;
  }

  function newLink(href, label, className) {
    const link = document.createElement("a");
    if (className) link.className = className;
    routeLink(link, href, label);
    return link;
  }

  function brandNavigation() {
    for (const nav of document.querySelectorAll("nav:not(.studio-footer nav)")) {
      let mapped = 0;
      for (const [previous, href, label] of navigation) {
        const link = nav.querySelector(`a[href="${previous}"], a[data-fullframe-route="${href}"]`);
        if (!link) continue;
        routeLink(link, href, label);
        mapped++;
      }
      if (mapped === navigation.length && !nav.querySelector('a[href="/about"]')) {
        nav.append(newLink("/about", "About"));
      }
    }
    for (const button of document.querySelectorAll('button[href^="apply@"], button[href^="press@"]')) {
      button.hidden = true;
      button.inert = true;
    }
    for (const button of document.querySelectorAll('button.linkBtn[href="/team"]')) {
      button.replaceWith(newLink("/team", "Team", button.className));
    }
    for (const button of document.querySelectorAll("button.head__btn:has(.email)")) {
      if (button.closest("footer")) continue;
      button.replaceWith(newLink(projectPath, "Start a project", "fullframe-preview-cta"));
    }
  }

  function brandFooter(data) {
    const footer = document.querySelector("footer.grid");
    if (!footer || footer.querySelector(".studio-footer-panel")) return;
    footer.classList.add("studio-footer");
    const panel = document.createElement("div");
    panel.className = "studio-footer-panel";
    const center = document.createElement("div");
    center.className = "studio-footer-center";
    const links = document.createElement("nav");
    links.setAttribute("aria-label", "Footer navigation");
    for (const [, href, label] of navigation) links.append(newLink(href, label));
    const actions = document.createElement("div");
    actions.className = "studio-footer-actions";
    actions.append(newLink(projectPath, "Start a project", "studio-footer-primary"),
      newLink("/team", "Team"));
    center.append(links, actions);
    const base = document.createElement("div");
    base.className = "studio-footer-base";
    const logo = document.createElement("img");
    logo.src = "/wordmark-inverse.svg";
    logo.alt = "Fullframe Studio";
    const home = newLink("/", "", "studio-footer-logo");
    home.append(logo);
    const details = document.createElement("div");
    for (const { label, url } of data?.socials || []) details.append(newLink(url, label));
    base.append(home, details);
    panel.append(center, base);
    for (const child of footer.children) {
      child.hidden = true;
      child.inert = true;
    }
    footer.append(panel);
    footerObserver?.disconnect();
    footerObserver = new IntersectionObserver(([entry]) => {
      entry.target.toggleAttribute("data-in-view", entry.isIntersecting);
    });
    footerObserver.observe(footer);
  }

  function brandServices(section, data) {
    if (!section) return;
    const title = section.querySelector(".section-head h2");
    const description = section.querySelector(".section-head p");
    if (title) title.textContent = "Services";
    if (description) description.textContent = data.programsTitle;
    routeLink(section.querySelector(".section-head > a"), "/services", "Explore services");
    const all = section.querySelector(".all-programs");
    if (all) routeLink(all, "/services", `All services (${data.servicesCount})`, all.querySelector("span"));
    const links = section.querySelectorAll(".program a");
    data.services.forEach((service, index) => {
      const link = links[index];
      if (!link) return;
      routeLink(link, "/services/" + service.slug, service.name, link.querySelector(".program__title"));
      const excerpt = link.querySelector(".program__excerpt");
      if (excerpt) excerpt.textContent = service.description;
    });
  }

  function brandStories(section, data) {
    if (!section) return;
    const panel = section.querySelector(".stories");
    if (panel) panel.dataset.fullframeStories = "true";
    const title = section.querySelector(".section-head h2");
    const description = section.querySelector(".section-head p");
    if (title) title.textContent = "Stories";
    if (description) description.textContent = data.storiesTitle;
    routeLink(section.querySelector(".section-head > a"), "/blog", "Read the stories");
    const slides = section.querySelectorAll(".stories__bg-img");
    const links = section.querySelectorAll("a.story-link");
    data.stories.forEach((story, index) => {
      panel?.style.setProperty(`--story-surface-${index + 1}`, story.background);
      const photo = mediaPath(story.image);
      if (slides[index] && photo) {
        slides[index].removeAttribute("srcset");
        slides[index].removeAttribute("sizes");
        slides[index].src = photo;
        slides[index].alt = story.alt;
      }
      routeLink(links[index], "/blog/" + story.slug, story.title, links[index]?.querySelector("span"));
    });
  }

  function mediaPath(value) {
    return typeof value === "string" &&
      /^\/(?:work\/[a-z0-9_-]+|media\/[a-f0-9-]{36})\.(webp|png|jpg|mp4)$/.test(value)
      ? value : "";
  }

  function renderReel(host, data) {
    const reel = mediaPath(data.reel);
    if (!host || !reel || !reel.endsWith(".mp4")) return () => {};
    const poster = mediaPath(data.reelPoster);
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "fullframe-preview-reel";
    trigger.setAttribute("aria-label", "Play Fullframe studio reel");
    const video = document.createElement("video");
    video.src = reel;
    if (poster) video.poster = poster;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "none";
    video.setAttribute("aria-hidden", "true");
    trigger.append(video);
    host.append(trigger);

    const dialog = document.createElement("dialog");
    dialog.className = "fullframe-reel-dialog";
    dialog.setAttribute("aria-label", "Fullframe studio reel");
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "×";
    close.setAttribute("aria-label", "Close reel");
    const player = document.createElement("video");
    player.preload = "none";
    player.src = reel;
    player.controls = true;
    player.playsInline = true;
    dialog.append(close, player);
    let previousOverflow;
    document.body.append(dialog);

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    function playback() {
      if (visible && !reduced.matches && !dialog.open && document.visibilityState === "visible") {
        if (video.paused) video.play().catch(() => {});
      } else video.pause();
    }
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .2;
      playback();
    }, { threshold: .2 });
    const preload = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      if (!reduced.matches) video.preload = "metadata";
      preload.disconnect();
    }, { rootMargin: "160px 0px" });
    visibility.observe(trigger);
    preload.observe(trigger);
    reduced.addEventListener("change", playback);
    document.addEventListener("visibilitychange", playback);
    trigger.addEventListener("click", event => {
      event.stopPropagation();
      previousOverflow = document.body.style.overflow;
      dialog.showModal();
      document.body.style.overflow = "hidden";
      playback();
      player.play().catch(() => {});
    });
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener("close", () => {
      player.pause();
      document.body.style.overflow = previousOverflow ?? "";
      playback();
    });
    return () => {
      visibility.disconnect();
      preload.disconnect();
      reduced.removeEventListener("change", playback);
      document.removeEventListener("visibilitychange", playback);
      video.pause();
      player.pause();
      if (dialog.open) document.body.style.overflow = previousOverflow ?? "";
      dialog.remove();
    };
  }

  function animateCaseShelf(shelf) {
    const reveal = new IntersectionObserver(([entry]) => {
      shelf.dataset.entered = String(entry.isIntersecting || entry.boundingClientRect.bottom < 0);
    }, { rootMargin: "0px 0px 56px" });
    reveal.observe(shelf);

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const videos = [...shelf.querySelectorAll("video")];
    const videosInView = new Set();
    function updateVideos() {
      const allowPlayback = !reducedMotion.matches && document.visibilityState === "visible";
      for (const video of videos) {
        if (allowPlayback && videosInView.has(video)) {
          if (video.paused) video.play().catch(() => {});
        } else video.pause();
      }
    }
    const videoObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= .3) videosInView.add(entry.target);
        else videosInView.delete(entry.target);
      }
      updateVideos();
    }, { threshold: .3 });
    for (const video of videos) videoObserver.observe(video);
    reducedMotion.addEventListener("change", updateVideos);
    document.addEventListener("visibilitychange", updateVideos);

    let drag;
    let frame = 0;
    let suppressClick = false;
    shelf.addEventListener("pointerdown", event => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      suppressClick = false;
      const offset = shelf.scrollLeft;
      drag = { pointer: event.pointerId, x: event.clientX, offset, target: offset };
    });
    shelf.addEventListener("pointermove", event => {
      if (event.pointerId !== drag?.pointer) return;
      const delta = event.clientX - drag.x;
      if (!suppressClick && Math.abs(delta) < 5) return;
      if (!suppressClick) {
        suppressClick = true;
        shelf.setPointerCapture(event.pointerId);
        shelf.dataset.dragging = "true";
      }
      drag.target = drag.offset - delta;
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        if (drag) shelf.scrollLeft = drag.target;
      });
    });
    function endDrag(event) {
      if (!drag || event.pointerId !== drag.pointer) return;
      cancelAnimationFrame(frame);
      frame = 0;
      if (suppressClick) shelf.scrollLeft = drag.target;
      drag = undefined;
      delete shelf.dataset.dragging;
    }
    shelf.addEventListener("pointerup", endDrag);
    shelf.addEventListener("pointercancel", endDrag);
    shelf.addEventListener("lostpointercapture", endDrag);
    shelf.addEventListener("pointerleave", event => {
      if (!suppressClick) endDrag(event);
    });
    shelf.addEventListener("click", event => {
      if (suppressClick && event.detail > 0) {
        event.preventDefault();
        event.stopPropagation();
      }
      suppressClick = false;
    }, { capture: true });
    return () => {
      reveal.disconnect();
      videoObserver.disconnect();
      reducedMotion.removeEventListener("change", updateVideos);
      document.removeEventListener("visibilitychange", updateVideos);
      cancelAnimationFrame(frame);
      videosInView.clear();
      updateVideos();
    };
  }

  function renderCaseShelf(section, projects) {
    if (!section || !projects.length) return () => {};
    const shelf = document.createElement("div");
    shelf.className = "fullframe-reference-shelf";
    shelf.dataset.entered = "false";
    shelf.setAttribute("aria-label", "Fullframe case studies");
    for (const [index, project] of projects.entries()) {
      const cover = mediaPath(project.image);
      if (!cover || !/^[a-z0-9-]+$/.test(project.slug)) continue;
      const link = document.createElement("a");
      link.href = "/work/" + project.slug;
      link.setAttribute("aria-label", project.client);
      link.style.setProperty("--fullframe-card-ratio", [2 / 3, 3 / 4, 4 / 5][index % 3]);
      link.draggable = false;
      link.style.setProperty("--fullframe-card-delay", `${60 + Math.min(index, 4) * 45}ms`);
      const clip = mediaPath(project.video);
      if (clip.endsWith(".mp4")) {
        const video = document.createElement("video");
        video.src = clip;
        video.poster = cover;
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.preload = "none";
        video.setAttribute("aria-hidden", "true");
        link.append(video);
      } else {
        const image = document.createElement("img");
        image.src = cover;
        image.alt = project.alt;
        image.loading = "lazy";
        image.decoding = "async";
        image.draggable = false;
        link.append(image);
      }
      shelf.append(link);
    }
    if (!shelf.childElementCount) return () => {};
    const capturedShelf = section.querySelector(".shelf");
    if (capturedShelf) {
      capturedShelf.hidden = true;
      capturedShelf.inert = true;
    }
    section.append(shelf);
    const original = section.querySelector(".section-head > a");
    if (original) {
      const explore = original.cloneNode(true);
      explore.classList.add("fullframe-explore");
      routeLink(explore, "/work", "See the work");
      original.after(explore);
    }
    return animateCaseShelf(shelf);
  }

  function renderHome(title, data) {
    title.textContent = data.headline;
    title.dataset.fullframeBranded = "true";
    const caption = document.createElement("p");
    caption.className = "fullframe-studio-caption";
    caption.textContent = data.introduction;
    const scrollMotion = document.createElement("div");
    scrollMotion.className = "fullframe-intro-scroll";
    scrollMotion.append(caption);
    title.parentElement.append(scrollMotion);

    const cases = document.querySelector(".index-page .case-studies");
    const caseDescription = cases?.querySelector(".section-head hgroup p");
    if (caseDescription) caseDescription.textContent = data.projectsTitle;
    cleanupShelf = renderCaseShelf(cases, data.projects);
    brandServices(document.querySelector(".index-page .programs"), data);
    brandStories(document.querySelector(".index-page .arts-culture"), data);
    const home = title.closest(".index-page");
    const footer = document.querySelector(".studio-footer");
    if (home && footer) {
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        home.dataset.storiesSeen = "true";
        observer.disconnect();
      });
      observer.observe(footer);
      cleanupStories = () => observer.disconnect();
    }
    cleanupReel = renderReel(document.querySelector(".index-page .reel .preview-wrapper"), data);
  }

  function refresh() {
    pending = false;
    document.querySelector('header.app-header a.logo[aria-label="go to homepage"]')
      ?.setAttribute("aria-label", "Fullframe Studio home");
    if (document.title.includes("COLLINS")) {
      document.title = document.title.replace(/COLLINS/g, "Fullframe Studio");
    }
    brandNavigation();
    const title = location.pathname === "/" && document.querySelector(".index-page .head__title");
    const changedHome = title !== boundHome;
    if (changedHome) {
      cleanupReel();
      cleanupShelf();
      cleanupStories();
      cleanupReel = () => {};
      cleanupShelf = () => {};
      cleanupStories = () => {};
      boundHome = title;
    }

    portfolio ??= fetch("/api/portfolio-preview")
      .then(response => response.ok ? response.json() : null)
      .catch(() => null);
    portfolio.then(data => {
      brandFooter(data);
      if (!data) {
        if (title) title.dataset.fullframeBranded = "fallback";
        return;
      }
      if (changedHome && title && boundHome === title && title.isConnected) renderHome(title, data);
    });
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(refresh);
  }

  function start() {
    window.addEventListener("keydown", event => {
      if (event.key !== "Escape") return;
      const dialog = document.querySelector(".fullframe-reel-dialog[open]");
      if (!dialog) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      dialog.close();
    }, { capture: true });
    document.addEventListener("click", event => {
      const link = event.target instanceof Element && event.target.closest("a[data-fullframe-route]");
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      location.assign(link.href);
    }, { capture: true });
    const regions = "header, footer, nav, .index-page, .head__title, button.head__btn";
    const changes = new MutationObserver(records => {
      if (boundHome && !boundHome.isConnected || records.some(record =>
        [...record.addedNodes].some(node => node instanceof Element &&
          (node.matches(regions) || node.querySelector(regions))))) schedule();
    });
    changes.observe(document.body, { childList: true, subtree: true });
    const title = document.querySelector("title");
    if (title) new MutationObserver(schedule).observe(title, { childList: true, subtree: true, characterData: true });
    window.addEventListener("popstate", schedule);
    schedule();
  }

  function afterHydration() {
    const app = document.getElementById("__nuxt");
    let elapsed = 0;
    const timer = window.setInterval(() => {
      elapsed += 50;
      if (app && !app.__vue_app__ && elapsed < 5000) return;
      window.clearInterval(timer);
      start();
    }, 50);
  }

  if (document.readyState === "complete") afterHydration();
  else window.addEventListener("load", afterHydration, { once: true });
})();
