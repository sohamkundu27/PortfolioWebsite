(() => {
  if (!["sohamkundu.dev", "www.sohamkundu.dev"].includes(location.hostname)) return;
  if (navigator.globalPrivacyControl === true || window.__portfolioAnalyticsInit) return;
  window.__portfolioAnalyticsInit = true;
  // The privacy disclosure/opt-out control is an optional enhancement: if a
  // document embeds one, wire it up below. If not, measurement still runs,
  // gated the same way, just without a visible toggle.
  const privacy = document.querySelector("[data-analytics-privacy]");
  const choiceButton = privacy?.querySelector("[data-analytics-choice]");

  const storageKey = "portfolio.posthog.preference.v1";
  let choice;
  try { choice = localStorage.getItem(storageKey); } catch { /* Storage can be blocked. */ }
  let config;
  let started = false;
  let sdkReady = false;
  let sdkFailed = false;
  const pendingEvents = [];

  const allowed = () => Boolean(config) && navigator.globalPrivacyControl !== true &&
    choice !== "denied" && (choice === "granted" || !config.requireConsent);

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
  let foregroundMs = 0;
  let visibleSince;
  const send = (eventName) => {
    if (!allowed() || sdkFailed) return;
    if (sdkReady) window.posthog.capture(eventName);
    else if (pendingEvents.length < 32) pendingEvents.push(eventName);
  };
  // Use static action names and portfolio content IDs. Never emit DOM text or URLs.
  const trackedClick = /^(?:nav_(?:experience|projects|awards|contact|back-to-top|menu_open|menu_close)|(?:contact|social)_(?:github|linkedin|email)|replay_(?:speed_[124]|jump_now_(?:transport|timeline))|(?:project|experience)_[a-z0-9_-]+|award_[a-z0-9-]+_link(?:_[a-z0-9_]+)?|slideshow_back_to_projects_(?:header|footer)|analytics_posthog_privacy_statement)$/;
  const trackedAction = /^(?:replay_(?:play|pause|restart|previous|next)|timeline_playhead_pause|award_[a-z0-9-]+_flip|slideshow_(?:arrow|keyboard)_(?:previous|next))$/;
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
    if (!(details instanceof HTMLDetailsElement)) return;
    if (details.dataset.analyticsDisclosure === "experience_shared_tags") {
      send(details.open ? "experience_shared_tags_expand" : "experience_shared_tags_collapse");
    } else if (details.hasAttribute("data-analytics-privacy")) {
      send(details.open ? "analytics_preferences_open" : "analytics_preferences_close");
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
    if (document.hidden && visibleSince !== undefined) {
      foregroundMs += performance.now() - visibleSince;
      visibleSince = undefined;
    } else if (!document.hidden && visibleSince === undefined) {
      visibleSince = performance.now();
    }
    visibleSections.forEach(updateSectionTimer);
  }

  function referralOrigin(value) {
    try {
      const url = new URL(value);
      if (url.protocol === "http:" || url.protocol === "https:") {
        return url.origin;
      }
    } catch { /* Non-URL values are omitted. */ }
  }

  function beforeSend(event) {
    if (!allowed() || !event) return null;
    const props = event.properties ?? {};
    for (const key of Object.keys(props)) {
      if (/(?:^|_)(?:utm|gclid|fbclid|msclkid|wbraid|gbraid)(?:_|$)/i.test(key) ||
          /url|referrer|query|pathname/i.test(key) || key === "$set" || key === "$set_once") {
        delete props[key];
      }
    }
    props.$current_url = location.origin + location.pathname;
    props.$pathname = location.pathname;
    const referrer = referralOrigin(document.referrer);
    props.$referrer = referrer ?? "$direct";
    props.$referring_domain = referrer ? new URL(referrer).hostname : "$direct";
    if (config.country) props.portfolio_country = config.country;
    if (event.event === "$pageleave") {
      const total = foregroundMs + (visibleSince === undefined ? 0 : performance.now() - visibleSince);
      props.engaged_seconds = Math.round(total / 1000);
    }
    event.properties = props;
    return event;
  }

  function start() {
    if (started || !allowed() || window.posthog) return;
    started = true;
    if (!document.hidden) visibleSince = performance.now();

    // Minimal form of PostHog's official asynchronous bootstrap. Only one SDK
    // is loaded on each document, including the static slide viewer.
    const sdk = window.posthog = [];
    sdk.__SV = 1;
    sdk._i = [[config.token, {
      api_host: config.host,
      cookieless_mode: "always",
      persistence: "memory",
      disable_persistence: true,
      person_profiles: "never",
      capture_pageview: true,
      capture_pageleave: true,
      autocapture: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_external_dependency_loading: true,
      advanced_disable_flags: true,
      capture_performance: false,
      capture_dead_clicks: false,
      capture_exceptions: false,
      enable_heatmaps: false,
      before_send: beforeSend,
      loaded(instance) {
        sdkReady = true;
        for (const name of pendingEvents.splice(0)) {
          if (allowed()) instance.capture(name);
        }
      },
    }, "posthog"]];
    const script = document.createElement("script");
    script.async = true;
    script.src = config.host.replace(".i.posthog.com", "-assets.i.posthog.com") + "/static/array.js";
    script.onerror = () => {
      sdkFailed = true;
      pendingEvents.length = 0;
    };
    document.head.append(script);

    document.addEventListener("click", onClick, { capture: true, passive: true });
    document.addEventListener("auxclick", onClick, { capture: true, passive: true });
    document.addEventListener("change", onChange, { capture: true, passive: true });
    document.addEventListener("toggle", onDisclosure, { capture: true, passive: true });
    document.addEventListener("portfolio-analytics-action", onInteraction);
    window.addEventListener("scroll", onScroll, { passive: true });
    checkScrollDepth();
    document.addEventListener("visibilitychange", onVisibility);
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
    }
  }

  function syncChoice() {
    if (choiceButton) {
      choiceButton.textContent = allowed() ? "Disable analytics" : "Allow analytics";
      choiceButton.hidden = !config;
    }
    if (allowed()) start();
    else if (started) {
      // Always-cookieless mode ignores the SDK opt-out API. A new document
      // stops its listeners; before_send blocks new events immediately.
      pendingEvents.length = 0;
      location.reload();
    }
  }

  if (choiceButton) {
    choiceButton.addEventListener("click", () => {
      choice = allowed() ? "denied" : "granted";
      try {
        localStorage.setItem(storageKey, choice);
      } catch {
        // Honoring a page-only opt-out must not reload and re-enable analytics.
        if (choice === "denied") {
          choiceButton.textContent = "Analytics disabled for this page";
          choiceButton.disabled = true;
          pendingEvents.length = 0;
          return;
        }
      }
      syncChoice();
    });
  }
  window.addEventListener("storage", (event) => {
    if (event.storageArea !== localStorage || (event.key !== storageKey && event.key !== null)) return;
    choice = event.newValue;
    syncChoice();
  });

  fetch("/api/analytics/config").then(async (response) => {
    if (!response.ok || response.status === 204) return;
    config = await response.json();
    if (privacy) privacy.hidden = false;
    syncChoice();
  }).catch(() => { /* Analytics stays off if configuration is unavailable. */ });
})();
