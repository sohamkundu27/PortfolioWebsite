(() => {
  if (!["sohamkundu.dev", "www.sohamkundu.dev"].includes(location.hostname)) return;
  if (window.__portfolioAnalyticsInit) return;
  window.__portfolioAnalyticsInit = true;

  const storageKey = "portfolio.posthog.preference.v1";
  const privacy = document.querySelector("[data-analytics-privacy]");
  const choiceButton = privacy?.querySelector("[data-analytics-choice]");
  const presentation = document.querySelector("[data-analytics-section=presentation]");
  const presentationId = "drone-range-ekf";
  const pagePath = presentation ? "/presentations/drone-range-ekf/index.html" : location.pathname === "/" ? "/" : "/other";
  const pending = [];
  const transport = { transport: "sendBeacon", send_instantly: true };
  let choice;
  try { choice = localStorage.getItem(storageKey); } catch { /* Storage can be blocked. */ }
  let config;
  let instance;
  let started = false;
  let failed = false;
  let pageId;
  let startedAt;
  let ended = false;
  let visibleSince;
  let foregroundMs = 0;
  let engagedMs = 0;
  let activeSince;
  let activeUntil = 0;

  const gpc = () => navigator.globalPrivacyControl === true;
  const allowed = () => Boolean(config) && !gpc() && choice !== "denied" &&
    (choice === "granted" || !config.requireConsent);

  function send(event, properties) {
    if (failed || !allowed()) return;
    if (instance) instance.capture(event, properties, transport);
    else if (pending.length < 128) pending.push([event, properties]);
  }

  const sdkFields = new Set([
    "token", "distinct_id", "$cookieless_mode", "$process_person_profile", "$geoip_disable",
    "$lib", "$lib_version", "$browser", "$device_type", "$os",
  ]);
  const eventFields = new Set([
    "section", "action", "element_id", "element_name", "element_type", "interaction_kind", "input_method",
    "project_id", "project_name", "award_id", "award_name", "experience_id", "experience_name",
    "closed_award_id", "collapsed_experience_id", "destination", "destination_type", "menu_closed",
    "presentation_id", "slide_number", "from_slide", "furthest_slide_reached", "total_slides", "changed",
    "playback_speed", "reached_now", "direction", "depth_percent", "engaged_seconds", "foreground_seconds",
    "duration_seconds",
  ]);
  const portfolioEvents = new Set([
    "$pageview", "$pageleave", "portfolio_interaction", "section_view", "scroll_depth",
    "project_view", "project_engagement", "experience_view", "mission_replay_completed",
    "presentation_opened", "presentation_slide_viewed", "presentation_completed",
  ]);

  function beforeSend(event) {
    if (!allowed() || !event || !portfolioEvents.has(event.event)) return null;
    const raw = event.properties ?? {};
    const properties = {};
    for (const [key, value] of Object.entries(raw)) {
      if (sdkFields.has(key) || eventFields.has(key)) properties[key] = value;
    }
    // The SDK uses this sentinel in cookieless mode. Never forward a browser-generated identity.
    properties.distinct_id = "$posthog_cookieless";
    properties.$cookieless_mode = true;
    properties.$process_person_profile = false;
    properties.page_path = pagePath;
    properties.page_id = pageId;
    properties.$current_url = location.origin + pagePath;
    properties.$pathname = pagePath;
    properties.$host = location.hostname;
    properties.device_type = raw.$device_type ?? "Unknown";
    properties.browser = raw.$browser ?? "Unknown";
    try {
      const referrer = new URL(document.referrer);
      if (["http:", "https:"].includes(referrer.protocol)) {
        properties.$referrer = referrer.origin;
        properties.$referring_domain = referrer.hostname;
      }
    } catch { /* Direct visit. */ }
    properties.$referrer ??= "$direct";
    properties.$referring_domain ??= "$direct";
    if (config.country) properties.portfolio_country = config.country;
    if (config.region) properties.portfolio_region = config.region;
    return { ...event, properties };
  }

  function readMetadata(value) {
    if (typeof value !== "string") return null;
    try { return JSON.parse(value); } catch { return null; }
  }

  function foregroundTime(now = performance.now()) {
    return foregroundMs + (visibleSince === undefined ? 0 : now - visibleSince);
  }

  function engagedTime(now) {
    return engagedMs + (activeSince === undefined ? 0 : Math.max(0, Math.min(now, activeUntil) - activeSince));
  }

  function markActive() {
    if (!started || document.hidden) return;
    const now = performance.now();
    if (activeSince === undefined || now > activeUntil) {
      engagedMs = engagedTime(now);
      activeSince = now;
    }
    activeUntil = now + 30_000;
  }

  const openProjects = new Map();
  function finishProject(id, opened) {
    if (!opened) return;
    openProjects.delete(id);
    send("project_engagement", {
      section: "projects", project_id: id, project_name: opened.name,
      foreground_seconds: Math.round((foregroundTime() - opened.at) / 1000),
    });
  }

  function interaction(properties) {
    if (!properties?.element_id) return;
    if (!config) {
      // The jurisdiction gate is still pending. A later explicit opt-in never replays pre-consent actions.
      if (choice !== "denied" && !gpc() && earlyInteractions.length < 32) earlyInteractions.push(properties);
      return;
    }
    if (!allowed()) return;
    send("portfolio_interaction", properties);
    if (properties.element_type !== "card" || properties.section !== "projects") return;
    if (properties.action === "open") {
      openProjects.set(properties.project_id, { name: properties.project_name, at: foregroundTime() });
    } else if (properties.action === "close") {
      finishProject(properties.project_id, openProjects.get(properties.project_id));
    }
  }

  const earlyInteractions = [];

  function onClick(event) {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest("a[href]");
    if (event.type === "auxclick" && (event.button !== 1 || !link)) return;
    if (link && /resume|résumé|(?:^|[\/_.-])cv(?:[\/_.-]|$)/i.test(link.pathname)) return;
    if (event.target.closest(":disabled, [aria-disabled='true']")) return;
    const control = event.target.closest("[data-analytics-click]");
    const summary = event.target.closest("summary");
    const properties = readMetadata(control?.dataset.analyticsClick);
    if (!properties && summary?.parentElement?.hasAttribute("data-analytics-privacy")) {
      interaction({
        element_id: presentation ? "presentation.privacy" : "footer.privacy",
        element_name: "Privacy preferences", element_type: "disclosure",
        section: presentation ? "presentation" : "footer", action: summary.parentElement.open ? "close" : "open",
        interaction_kind: "click", input_method: event.detail === 0 ? "keyboard" : "pointer",
      });
      return;
    }
    if (!properties) return;
    if (link) {
      const external = link.origin !== location.origin;
      if (link.protocol === "mailto:") {
        properties.destination = "email";
        properties.destination_type = "email";
      } else if (["https:", "http:"].includes(link.protocol)) {
        // Hrefs on registered controls come from site content. Omit query strings and external fragments.
        properties.destination = external ? link.origin + link.pathname : link.pathname + link.hash;
        properties.destination_type = external ? "external" : "internal";
      }
    } else if (properties.action === "copy_email") {
      properties.destination = "email";
      properties.destination_type = "email";
    }
    interaction({ ...properties, interaction_kind: "click", input_method: event.detail === 0 ? "keyboard" : "pointer" });
  }

  const rangeKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);
  let keyboardRange;
  document.addEventListener("keydown", (event) => {
    if (rangeKeys.has(event.key) && event.target instanceof HTMLInputElement && event.target.type === "range") {
      keyboardRange = event.target;
    }
  }, { capture: true, passive: true });
  document.addEventListener("pointerdown", () => { keyboardRange = undefined; }, { capture: true, passive: true });

  document.addEventListener("change", (event) => {
    if (!(event.target instanceof HTMLInputElement)) return;
    const { analyticsScrub, analyticsKeyboardScrub, analyticsNow } = event.target.dataset;
    const keyboard = keyboardRange === event.target;
    const properties = readMetadata(analyticsScrub ?? (keyboard ? analyticsKeyboardScrub : undefined));
    if (properties) interaction({
      ...properties, interaction_kind: "gesture", input_method: keyboard ? "keyboard" : "pointer",
      reached_now: Math.floor(event.target.valueAsNumber) === Math.floor(Number(analyticsNow)),
    });
  }, { capture: true, passive: true });

  document.addEventListener("click", onClick, { capture: true, passive: true });
  document.addEventListener("auxclick", onClick, { capture: true, passive: true });
  document.addEventListener("portfolio-analytics-action", (event) => interaction(event.detail));
  document.addEventListener("portfolio-analytics-replay-complete", (event) => {
    send("mission_replay_completed", { section: "mission_replay", playback_speed: event.detail });
  });

  function observeOnce(nodes, rootMargin, dwell, record) {
    if (!nodes.length || !("IntersectionObserver" in window)) return;
    const visible = new Map();
    function schedule(node) {
      clearTimeout(visible.get(node));
      visible.set(node, document.hidden ? undefined : setTimeout(() => {
        visible.delete(node);
        observer.unobserve(node);
        record(node);
      }, dwell));
    }
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.0001) schedule(entry.target);
        else {
          clearTimeout(visible.get(entry.target));
          visible.delete(entry.target);
        }
      }
    }, { rootMargin, threshold: 0.0001 });
    nodes.forEach((node) => observer.observe(node));
    document.addEventListener("visibilitychange", () => visible.forEach((_, node) => schedule(node)));
  }

  function measureScroll() {
    const thresholds = [10, 25, 50, 75, 90, 100];
    let next = 0;
    let timer;
    let peak = 0;

    function check() {
      clearTimeout(timer);
      timer = undefined;
      const root = document.scrollingElement;
      if (!root || document.hidden) return;
      const distance = root.scrollHeight - root.clientHeight;
      const reached = Math.max(peak, root.scrollTop);
      peak = 0;
      if (distance <= 1) return;
      const percent = reached >= distance - 1 ? 100 : 100 * reached / distance;
      while (next < thresholds.length && percent >= thresholds[next]) {
        send("scroll_depth", { depth_percent: thresholds[next++] });
      }
      if (next === thresholds.length) window.removeEventListener("scroll", onScroll);
    }
    function onScroll() {
      peak = Math.max(peak, window.scrollY);
      if (timer === undefined) timer = setTimeout(check, 120);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    check();
  }

  function measureAwardsScroll() {
    const board = document.querySelector("[data-analytics-awards-board]");
    if (!board) return;
    let gesture;
    let touch;
    let timer;
    let settledLeft = board.scrollLeft;

    function finish() {
      settledLeft = board.scrollLeft;
      if (!gesture) return;
      const { start, input_method } = gesture;
      gesture = undefined;
      const delta = settledLeft - start;
      if (Math.abs(delta) < 12) return;
      interaction({
        element_id: "awards.carousel", element_name: "Awards carousel", element_type: "carousel",
        section: "awards", action: "scroll", interaction_kind: "gesture", input_method,
        direction: delta > 0 ? "next" : "previous",
      });
    }

    function settle() {
      clearTimeout(timer);
      timer = setTimeout(finish, 250);
    }
    function arm(input_method) {
      // A passive wheel or touch event can arrive after the compositor has moved the board.
      if (!gesture) gesture = { start: settledLeft, input_method };
      settle();
    }
    board.addEventListener("scroll", settle, { passive: true });
    board.addEventListener("wheel", (event) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || (event.shiftKey && event.deltaY)) arm("wheel");
    }, { passive: true });
    board.addEventListener("touchstart", (event) => {
      const point = event.touches[0];
      touch = point ? { x: point.clientX, y: point.clientY } : undefined;
    }, { passive: true });
    board.addEventListener("touchmove", (event) => {
      const point = event.touches[0];
      if (touch && point && Math.abs(point.clientX - touch.x) > Math.max(8, Math.abs(point.clientY - touch.y))) {
        arm("touch");
      }
    }, { passive: true });
    board.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") arm("keyboard");
    }, { passive: true });
  }

  function start() {
    if (started || !allowed() || window.posthog) return;
    started = true;
    pageId = crypto.randomUUID();
    startedAt = performance.now();
    if (!document.hidden) visibleSince = startedAt;
    markActive();

    // One PostHog instance for the home page or the independently served presentation.
    const sdk = window.posthog = [];
    sdk.__SV = 1;
    sdk._i = [[config.token, {
      api_host: config.host,
      cookieless_mode: "always",
      persistence: "memory",
      disable_persistence: true,
      person_profiles: "never",
      capture_pageview: false,
      capture_pageleave: false,
      autocapture: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_external_dependency_loading: true,
      advanced_disable_flags: true,
      capture_performance: false,
      capture_dead_clicks: false,
      capture_exceptions: false,
      enable_heatmaps: false,
      disable_geoip: true,
      save_campaign_params: false,
      save_referrer: false,
      request_batching: false,
      before_send: beforeSend,
      loaded(posthog) {
        instance = posthog;
        send("$pageview");
        if (presentation) send("presentation_opened", { section: "presentation", presentation_id: presentationId });
        for (const [event, properties] of pending.splice(0)) send(event, properties);
      },
    }, "posthog"]];
    const script = document.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = config.host.replace(".i.posthog.com", "-assets.i.posthog.com") + "/static/array.js";
    script.onerror = () => {
      failed = true;
      pending.length = 0;
    };
    document.head.append(script);

    window.addEventListener("scroll", markActive, { passive: true });
    document.addEventListener("pointerdown", markActive, { passive: true });
    document.addEventListener("keydown", markActive, { passive: true });
    document.addEventListener("visibilitychange", () => {
      const now = performance.now();
      if (document.hidden) {
        foregroundMs = foregroundTime(now);
        visibleSince = undefined;
        engagedMs = engagedTime(now);
        activeSince = undefined;
      } else {
        visibleSince = now;
        markActive();
      }
    });
    window.addEventListener("pagehide", () => {
      if (ended) return;
      ended = true;
      openProjects.forEach((opened, id) => finishProject(id, opened));
      const now = performance.now();
      send("$pageleave", {
        duration_seconds: Math.round((now - startedAt) / 1000),
        foreground_seconds: Math.round(foregroundTime(now) / 1000),
        engaged_seconds: Math.round(engagedTime(now) / 1000),
      });
    });

    measureScroll();
    measureAwardsScroll();
    const centralViewport = "-15% 0px -40% 0px";
    observeOnce(document.querySelectorAll("#top, #experience, #projects, #awards, #contact, [data-analytics-section=presentation]"),
      centralViewport, 1000, (node) => send("section_view", {
        section: node.dataset.analyticsSection || (node.id === "top" ? "hero" : node.id),
      }));
    observeOnce(document.querySelectorAll("[data-analytics-section=footer]"), "0px", 1000,
      () => send("section_view", { section: "footer" }));
    observeOnce(document.querySelectorAll("[data-analytics-project]"), centralViewport, 750,
      (node) => send("project_view", { section: "projects", ...readMetadata(node.dataset.analyticsProject) }));
    observeOnce(document.querySelectorAll("[data-analytics-experience]"), centralViewport, 750,
      (node) => send("experience_view", { section: "experience", ...readMetadata(node.dataset.analyticsExperience) }));

    if (presentation) {
      const slides = [...presentation.querySelectorAll(".slide")];
      let furthest = 0;
      observeOnce(slides, "-20% 0px -35% 0px", 500, (node) => {
        const slide_number = Number(node.id.slice("slide-".length));
        furthest = Math.max(furthest, slide_number);
        const properties = {
          section: "presentation", presentation_id: presentationId, slide_number,
          total_slides: slides.length, furthest_slide_reached: furthest,
        };
        send("presentation_slide_viewed", properties);
        if (slide_number === slides.length) send("presentation_completed", properties);
      });
    }
  }

  function syncChoice() {
    if (choiceButton) {
      choiceButton.textContent = allowed() ? "Disable analytics" : "Allow analytics";
      choiceButton.hidden = !config || gpc();
    }
    if (allowed()) start();
    else {
      pending.length = 0;
      earlyInteractions.length = 0;
      openProjects.clear();
    }
  }

  choiceButton?.addEventListener("click", () => {
    choice = allowed() ? "denied" : "granted";
    let saved = true;
    try { localStorage.setItem(storageKey, choice); } catch { saved = false; }
    syncChoice();
    // Unload the SDK after revoking consent. before_send applies the new choice immediately.
    if (choice === "denied" && started && saved) {
      location.reload();
    } else if (choice === "denied" && !saved) {
      choiceButton.textContent = "Analytics disabled for this page";
      choiceButton.disabled = true;
    }
  });
  window.addEventListener("storage", (event) => {
    if (event.storageArea !== localStorage || (event.key !== storageKey && event.key !== null)) return;
    choice = event.newValue;
    syncChoice();
    if (choice === "denied" && started) location.reload();
  });

  if (!gpc()) {
    fetch("/api/analytics/config", { referrerPolicy: "no-referrer" }).then(async (response) => {
      if (!response.ok || response.status === 204) return;
      config = await response.json();
      if (privacy) privacy.hidden = false;
      syncChoice();
      for (const properties of earlyInteractions.splice(0)) interaction(properties);
    }).catch(() => { earlyInteractions.length = 0; });
  }
})();
