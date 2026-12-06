(() => {
  if (!["sohamkundu.dev", "www.sohamkundu.dev"].includes(location.hostname)) return;
  const preferences = document.querySelector("[data-analytics-preferences]");
  if (!preferences || document.getElementById("analytics-consent")) return;

  const storageKey = "portfolio.analytics.v1";
  const analyticsAllowed = () => navigator.globalPrivacyControl !== true;
  if (!analyticsAllowed()) return;
  let choice;
  try {
    choice = localStorage.getItem(storageKey);
  } catch {
    // Storage may be blocked. The choice then applies to this page only.
  }

  const panel = document.createElement("aside");
  panel.id = "analytics-consent";
  panel.className = "analytics-consent";
  panel.hidden = true;
  panel.setAttribute("aria-labelledby", "analytics-consent-title");
  panel.innerHTML = `
    <h2 id="analytics-consent-title">Optional analytics</h2>
    <p>Microsoft Clarity uses cookies, heatmaps, and session recordings to help improve this site.
      <a href="https://privacy.microsoft.com/privacystatement" data-analytics-click="analytics_microsoft_privacy_statement">Microsoft Privacy Statement</a>.
      You can change your choice in Analytics preferences.</p>
    <div class="analytics-consent-actions">
      <button type="button" data-analytics-choice="denied">Decline analytics</button>
      <button type="button" data-analytics-choice="granted">Allow analytics</button>
    </div>
  `;
  document.body.append(panel);
  preferences.hidden = false;
  const setOpen = (open, moveFocus = false) => {
    panel.hidden = !open;
    preferences.setAttribute("aria-expanded", String(open));
    if (moveFocus) (open ? panel.querySelector("button") : preferences).focus({ preventScroll: true });
  };
  setOpen(choice !== "granted" && choice !== "denied");
  let openedFromFooter = false;
  preferences.addEventListener("click", () => {
    openedFromFooter = panel.hidden;
    send(openedFromFooter ? "analytics_preferences_open" : "analytics_preferences_close");
    setOpen(panel.hidden, true);
  });
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      send("analytics_preferences_close");
      setOpen(false, true);
    }
  });

  let started = false;
  const lastScrub = new Map();
  const inspectedEdges = new Set();
  const depthThresholds = [10, 25, 50, 75, 90, 100];
  let nextDepth = 0;
  let depthTimer;
  let peakScrollTop = 0;
  let observer;
  let footerObserver;
  const pendingSections = new Map();
  const visibleSections = new Set();
  const send = (eventName) => {
    if (choice === "granted" && analyticsAllowed()) window.clarity?.("event", eventName);
  };
  // Use static action names and portfolio content IDs. Never emit DOM text or URLs.
  const trackedClick = /^(?:nav_(?:experience|projects|awards|contact|back-to-top|menu_open|menu_close)|(?:contact|social)_(?:github|linkedin|email)|replay_(?:speed_[124]|jump_now_(?:transport|timeline))|(?:project|experience)_[a-z0-9_-]+|award_[a-z0-9-]+_link|slideshow_back_to_projects_(?:header|footer)|analytics_microsoft_privacy_statement)$/;
  const trackedAction = /^(?:replay_(?:play|pause|restart|previous|next)|timeline_playhead_pause|award_[a-z0-9-]+_(?:drag|flip)|slideshow_(?:arrow|keyboard)_(?:previous|next))$/;
  const scrubEvents = new Set(["replay_scrubber", "timeline_mini_scrub", "timeline_playhead_drag"]);

  function onClick(event) {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest("a[href]");
    if (event.type === "auxclick" && (event.button !== 1 || !link)) return;
    // Keep resume links out of custom tracking, including inside a tracked card.
    if (link && /resume|résumé|(?:^|[\/_.-])cv(?:[\/_.-]|$)/i.test(link.pathname)) return;
    const control = event.target.closest("[data-analytics-click]");
    if (event.target.closest(":disabled, [aria-disabled='true']")) return;
    const name = control?.getAttribute("data-analytics-click");
    if (name && trackedClick.test(name)) send(name);
  }

  function recordScrub(name) {
    const now = performance.now();
    if (now - (lastScrub.get(name) ?? -Infinity) < 750) return;
    lastScrub.set(name, now);
    send(name);
  }

  function onChange(event) {
    if (!(event.target instanceof HTMLInputElement)) return;
    const name = event.target.getAttribute("data-analytics-scrub");
    if (scrubEvents.has(name)) recordScrub(name);
  }

  function onInteraction(event) {
    const name = event.detail;
    if (scrubEvents.has(name)) recordScrub(name);
    else if (typeof name === "string" && trackedAction.test(name)) send(name);
    else if (typeof name === "string" && /^experience_shared_edge_[a-z0-9-]+_to_[a-z0-9-]+$/.test(name) && !inspectedEdges.has(name)) {
      inspectedEdges.add(name);
      send(name);
    }
  }

  function onDisclosure(event) {
    const details = event.target;
    if (details instanceof HTMLDetailsElement && details.dataset.analyticsDisclosure === "experience_shared_tags") {
      send(details.open ? "experience_shared_tags_expand" : "experience_shared_tags_collapse");
    }
  }

  function checkScrollDepth() {
    depthTimer = undefined;
    const root = document.scrollingElement;
    if (!root) return;
    const distance = root.scrollHeight - root.clientHeight;
    const reached = Math.max(peakScrollTop, root.scrollTop);
    peakScrollTop = 0;
    if (distance <= 1) return;
    const percent = reached >= distance - 1 ? 100 : 100 * reached / distance;
    while (nextDepth < depthThresholds.length && percent >= depthThresholds[nextDepth]) {
      send("scroll_depth_" + depthThresholds[nextDepth] + "_percent");
      nextDepth++;
    }
    if (nextDepth === depthThresholds.length) window.removeEventListener("scroll", onScroll);
  }

  function onScroll() {
    peakScrollTop = Math.max(peakScrollTop, window.scrollY);
    if (depthTimer === undefined) depthTimer = setTimeout(checkScrollDepth, 120);
  }

  function updateSectionTimer(section) {
    clearTimeout(pendingSections.get(section));
    pendingSections.delete(section);
    if (document.hidden || !visibleSections.has(section)) return;
    pendingSections.set(section, setTimeout(() => {
      pendingSections.delete(section);
      visibleSections.delete(section);
      observer.unobserve(section);
      footerObserver?.unobserve(section);
      send("section_view_" + (section.dataset.analyticsSection || section.id));
    }, 1000));
  }

  function onVisibility() {
    visibleSections.forEach(updateSectionTimer);
  }

  function start() {
    if (started || !analyticsAllowed()) return;
    started = true;
    // Queue the consent signal before Microsoft's asynchronous project tag.
    window.clarity ||= function () {
      (window.clarity.q ||= []).push(arguments);
    };
    window.clarity("consentv2", { analytics_Storage: "granted", ad_Storage: "denied" });
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.clarity.ms/tag/zok7d15g15";
    document.head.append(tag);

    document.addEventListener("click", onClick, { capture: true, passive: true });
    document.addEventListener("auxclick", onClick, { capture: true, passive: true });
    document.addEventListener("change", onChange, { capture: true, passive: true });
    document.addEventListener("toggle", onDisclosure, { capture: true, passive: true });
    document.addEventListener("portfolio-analytics-action", onInteraction);
    window.addEventListener("scroll", onScroll, { passive: true });
    checkScrollDepth();
    if ("IntersectionObserver" in window) {
      const onIntersection = (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visibleSections.add(entry.target);
          else visibleSections.delete(entry.target);
          updateSectionTimer(entry.target);
        }
      };
      observer = new IntersectionObserver(onIntersection, { rootMargin: "-15% 0px -40% 0px" });
      document.querySelectorAll("#top, #experience, #projects, #awards, #contact, [data-analytics-section=slideshow]")
        .forEach((section) => observer.observe(section));
      footerObserver = new IntersectionObserver(onIntersection);
      document.querySelectorAll("[data-analytics-section=footer]")
        .forEach((section) => footerObserver.observe(section));
      document.addEventListener("visibilitychange", onVisibility);
    }
  }

  function revoke() {
    if (!started) return;
    observer?.disconnect();
    footerObserver?.disconnect();
    pendingSections.forEach((timer) => clearTimeout(timer));
    document.removeEventListener("visibilitychange", onVisibility);
    document.removeEventListener("click", onClick, true);
    document.removeEventListener("auxclick", onClick, true);
    document.removeEventListener("change", onChange, true);
    document.removeEventListener("toggle", onDisclosure, true);
    document.removeEventListener("portfolio-analytics-action", onInteraction);
    window.removeEventListener("scroll", onScroll);
    clearTimeout(depthTimer);
    window.clarity?.("consentv2", { analytics_Storage: "denied", ad_Storage: "denied" });
    // A denied Clarity signal may restart cookieless collection. Reload into
    // a document that never loads the tag so withdrawal stops collection.
    location.reload();
  }

  panel.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const next = event.target.closest("[data-analytics-choice]")?.getAttribute("data-analytics-choice");
    if (next !== "granted" && next !== "denied") return;
    choice = next;
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // Do not require browser storage for the current page's choice.
    }
    setOpen(false);
    // Return focus only when the panel was opened from the footer.
    if (openedFromFooter) preferences.focus({ preventScroll: true });
    if (next === "granted") start();
    else revoke();
  });
  window.addEventListener("storage", (event) => {
    if (event.storageArea !== localStorage || (event.key !== storageKey && event.key !== null)) return;
    choice = event.newValue;
    setOpen(choice !== "granted" && choice !== "denied");
    if (choice === "granted") start();
    else revoke();
  });
  if (choice === "granted") start();
})();
