import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { after, before, test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

const origin = "https://sohamkundu.dev";
const local = "http://127.0.0.1:38951";
const preference = "portfolio.posthog.preference.v1";
const presentation = "/presentations/drone-range-ekf/index.html";
const thresholds = [10, 25, 50, 75, 90, 100];
const projects = {
  slam: ["code"],
  claimready: ["live-site", "code"],
  "robot-arm": ["watch-demo", "code"],
  "drone-ekf": ["code", "slides"],
  greenhouse: ["code"],
};
const awards = {
  "university-madness": ["article", "live-site"],
  maddata25: ["article", "live-site"],
  "cal-hacks": ["video"],
  "fetch-defeat-the-odds": ["article", "live-site"],
  startingblock: ["live-site"],
  transcend: ["competition", "live-site"],
  "badger-launchpad": ["article", "live-site"],
};
const experiences = {
  perseus: ["company-site"], wision: ["lab-site"], honeywell: [],
  fipet: ["fipet-dev", "linkedin"], bcbs: [], compoptics: ["lab-site"], "wisc-auto": ["company-site"],
};
let browser;
let server;

before(async () => {
  if (!await fetch(local).then((res) => res.ok).catch(() => false)) {
    server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", "38951"], { stdio: "inherit" });
    for (let attempt = 0; attempt < 50; attempt++) {
      if (await fetch(local).then((res) => res.ok).catch(() => false)) break;
      assert.equal(server.exitCode, null, "Run npm run build before npm test");
      await delay(100);
    }
  }
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  server?.kill();
});

async function setup(t, { mobile = false, requireConsent = false, gpc = false, seed, slowSdk = false } = {}) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 },
    reducedMotion: "reduce",
    permissions: ["clipboard-read", "clipboard-write"],
  });

  await context.addInitScript(({ gpc, seed, preference }) => {
    if (gpc) Object.defineProperty(navigator, "globalPrivacyControl", { value: true });
    if (seed !== undefined && localStorage.getItem(preference) === null) localStorage.setItem(preference, seed);
  }, { gpc, seed, preference });
  let sdkRequests = 0;
  let configRequests = 0;
  let releaseSdk;
  const sdkGate = new Promise((resolve) => { releaseSdk = resolve; });
  t.after(async () => {
    releaseSdk();
    await context.unrouteAll({ behavior: "ignoreErrors" });
    await context.close();
  });
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin && url.pathname === "/api/analytics/config") {
      configRequests++;
      return route.fulfill({ json: { token: "phc_mock", host: "https://us.i.posthog.com", country: "US", region: "US-TX", requireConsent } });
    }
    if (url.origin === origin) {
      if (route.request().resourceType() === "image") return route.fulfill({ status: 204 });
      return route.fulfill({ response: await route.fetch({ url: local + url.pathname + url.search }) });
    }
    if (url.pathname === "/static/array.js" && url.hostname === "us-assets.i.posthog.com") {
      sdkRequests++;
      if (slowSdk) await sdkGate;
      return route.fulfill({ contentType: "application/javascript", body: `
        const settings = window.posthog._i[0][1];
        window.posthog = { capture(event, props, options) {
          const payload = settings.before_send({ event, properties: {
            ...props, $browser: "Chrome", $device_type: "Desktop", distinct_id: "unwanted",
            $current_url: location.href, $referrer: document.referrer, $set: { email: "private@example.com" },
            $device_id: "persistent-id", $screen_height: 900, $ip: "192.0.2.1"
          } });
          if (payload) navigator.sendBeacon("/analytics-test", JSON.stringify({ ...payload, options }));
        } };
        settings.loaded(window.posthog);
      ` });
    }
    return route.fulfill({ status: 200, body: "" });
  });

  const events = [];
  context.on("request", (request) => {
    if (new URL(request.url()).pathname === "/analytics-test") events.push(request.postDataJSON());
  });
  await context.route("**/analytics-test", (route) => route.fulfill({ status: 204 }));
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  async function checkEvent(name, properties, at = 0, expected = 1, waitMs = 3000) {
    const matches = () => events.slice(at).filter((event) => event.event === name &&
      Object.entries(properties).every(([key, value]) => event.properties[key] === value));
    for (let attempt = 0; attempt < waitMs / 30 && matches().length < expected; attempt++) await delay(30);
    assert.equal(matches().length, expected, JSON.stringify({ name, properties, recent: events.slice(at).map((e) => e.properties.element_id ?? e.event),
      sameControl: events.slice(at).filter((e) => e.properties.element_id === properties.element_id && e.event === name).map((e) => e.properties) }));
    return matches()[0];
  }
  return { context, page, events, checkEvent, sdkRequests: () => sdkRequests, configRequests: () => configRequests, releaseSdk };
}

function control(page, id) {
  return page.locator(`[data-analytics-click*='"element_id":"${id}"']:visible`);
}

async function activate(page, id) {
  const target = control(page, id);
  if (await target.getAttribute("target") !== "_blank") return target.click();
  const popup = page.waitForEvent("popup");
  await target.click();
  await (await popup).close();
}

async function clickAndCheck(fixture, id, properties = {}) {
  const { events, page, checkEvent } = fixture;
  const at = events.length;
  await activate(page, id);
  await checkEvent("portfolio_interaction", { element_id: id, interaction_kind: "click", ...properties }, at);
  assert.equal(events.slice(at).filter((event) => event.event === "portfolio_interaction").length, 1);
}

test("homepage navigation, project cards and links, and sanitized engagement payloads", async (t) => {
  const f = await setup(t);
  const { page, events, checkEvent, context } = f;
  await page.goto(origin + "/?email=private@example.com", { referer: "https://referrer.example/path?secret=yes" });
  const view = await checkEvent("$pageview", {
    page_path: "/", device_type: "Desktop", browser: "Chrome", portfolio_country: "US", portfolio_region: "US-TX",
    $referrer: "https://referrer.example", distinct_id: "$posthog_cookieless", $cookieless_mode: true,
  });
  assert.deepEqual(view.options, { transport: "sendBeacon", send_instantly: true });
  assert.ok(view.properties.page_id);
  assert.doesNotMatch(JSON.stringify(view), /private@example|secret=yes|persistent-id|192\.0\.2\.1/);
  assert.equal((await context.cookies()).length, 0);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await checkEvent("portfolio_interaction", { element_id: "nav.skip-to-content", input_method: "keyboard", destination: "/#main" });
  for (const id of ["experience", "projects", "awards", "contact"]) await clickAndCheck(f, `nav.desktop.${id}`, { destination: `/#${id}` });
  for (const section of ["hero", "contact"]) {
    await clickAndCheck(f, `${section}.github`, { destination_type: "external" });
    await clickAndCheck(f, `${section}.linkedin`, { destination_type: "external" });
    await clickAndCheck(f, `${section}.copy-email`, { destination: "email", action: "copy_email" });
  }
  const at = events.length;
  await control(page, "contact.copy-email").click({ clickCount: 2 });
  await checkEvent("portfolio_interaction", { element_id: "contact.copy-email" }, at, 2);

  for (const [id, links] of Object.entries(projects)) {
    const article = page.locator(`[data-analytics-project*='"project_id":"${id}"']`);
    await article.getByRole("button", { name: /Show project details/ }).click();
    await checkEvent("portfolio_interaction", { element_id: `projects.${id}.open`, project_id: id, action: "open" });
    await checkEvent("project_view", { project_id: id });
    for (const link of links) await clickAndCheck(f, `projects.${id}.${link}`, { project_id: id });
    const back = article.locator("[aria-label^='Project details for']");
    if (id === "slam") await back.click({ position: { x: 8, y: 8 } });
    else await back.press("Escape");
    await checkEvent("portfolio_interaction", { element_id: `projects.${id}.close`, project_id: id, action: "close",
      interaction_kind: id === "slam" ? "click" : "shortcut" });
    await checkEvent("project_engagement", { project_id: id });
  }

  await page.evaluate(() => window.scrollTo(0, document.scrollingElement.scrollHeight));
  await checkEvent("section_view", { section: "footer" });
  for (const depth_percent of thresholds) await checkEvent("scroll_depth", { depth_percent });
  const privacy = page.locator("[data-analytics-privacy] summary");
  await privacy.click();
  await checkEvent("portfolio_interaction", { element_id: "footer.privacy", action: "open" });
  await privacy.click();
  await checkEvent("portfolio_interaction", { element_id: "footer.privacy", action: "close" });
  await clickAndCheck(f, "footer.back-to-top", { destination: "/#top" });
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
  const leave = await checkEvent("$pageleave", { page_path: "/", page_id: view.properties.page_id });
  assert.ok(leave.properties.duration_seconds >= leave.properties.engaged_seconds);
});

test("mobile menu, award links, card flips, and manual carousel movement", async (t) => {
  const f = await setup(t, { mobile: true });
  const { page, checkEvent, events } = f;
  await page.goto(origin);
  await checkEvent("$pageview", {});
  await clickAndCheck(f, "nav.mobile.menu", { action: "open" });
  await clickAndCheck(f, "nav.mobile.menu", { action: "close" });
  await control(page, "nav.mobile.menu").click();
  await page.keyboard.press("Escape");
  await checkEvent("portfolio_interaction", { element_id: "nav.mobile.menu", action: "close", interaction_kind: "shortcut" });
  for (const id of ["experience", "projects", "awards", "contact"]) {
    await control(page, "nav.mobile.menu").click();
    await clickAndCheck(f, `nav.mobile.${id}`, { menu_closed: true });
  }
  await page.locator("#awards").scrollIntoViewIfNeeded();
  const board = page.locator("[data-analytics-awards-board]");
  await board.evaluate((node) => { node.scrollLeft = 150; });
  await delay(350);
  assert.ok(!events.some((event) => event.properties.element_id === "awards.carousel"));
  await board.hover();
  await board.evaluate((node) => { node.scrollLeft = 0; });
  await page.waitForFunction(() => document.querySelector("[data-analytics-awards-board]").scrollLeft < 10);
  await delay(350);
  await page.mouse.wheel(400, 0);
  await checkEvent("portfolio_interaction", { element_id: "awards.carousel", input_method: "wheel", direction: "next" });
  for (const [id, links] of Object.entries(awards)) {
    await clickAndCheck(f, `awards.${id}.card`, { award_id: id, action: "open" });
    for (const link of links) await clickAndCheck(f, `awards.${id}.${link}`, { award_id: id });
    await clickAndCheck(f, `awards.${id}.card`, { award_id: id, action: "close" });
  }
  assert.equal(await page.locator("[data-award-id]").count(), Object.keys(awards).length);
});

test("experience timeline, graph, inspectors, and Mission Replay controls", async (t) => {
  const f = await setup(t);
  const { page, checkEvent, events } = f;
  await page.goto(origin);
  await checkEvent("$pageview", {});
  for (const [id, links] of Object.entries(experiences)) {
    await clickAndCheck(f, `experience.timeline.${id}`, { experience_id: id });
    await clickAndCheck(f, `experience.pose-graph.${id}`, { experience_id: id });
    for (const link of links) await clickAndCheck(f, `experience.${id}.${link}`, { experience_id: id });
  }
  await clickAndCheck(f, "experience.inspector.desktop.next");
  await clickAndCheck(f, "experience.inspector.desktop.previous");
  await clickAndCheck(f, "experience.timeline.wisc-auto");
  await page.getByRole("button", { name: "Next role", exact: true }).first().click();
  await checkEvent("portfolio_interaction", { element_id: "replay.next", changed: true });
  await page.getByRole("button", { name: "Previous role", exact: true }).first().click();
  await checkEvent("portfolio_interaction", { element_id: "replay.previous", changed: true });
  for (const speed of [1, 2, 4]) await clickAndCheck(f, `replay.speed.${speed}`, { playback_speed: speed });
  const range = page.getByRole("slider", { name: "Scrub replay" });
  const box = await range.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await checkEvent("portfolio_interaction", { element_id: "replay.scrubber", interaction_kind: "gesture" });
  const playhead = page.getByRole("button", { name: /Playhead at/ });
  await playhead.click();
  await checkEvent("portfolio_interaction", { element_id: "replay.timeline.playhead", action: "pause" });
  const handle = await playhead.boundingBox();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + handle.width / 2 + 50, handle.y + handle.height / 2, { steps: 5 });
  await page.mouse.up();
  await checkEvent("portfolio_interaction", { element_id: "replay.timeline.playhead", action: "scrub" });
  await clickAndCheck(f, "experience.timeline.wisc-auto");
  await page.getByRole("button", { name: "Play replay", exact: true }).click();
  await checkEvent("portfolio_interaction", { element_id: "replay.playback", action: "play" });
  await page.getByRole("button", { name: "Pause replay", exact: true }).click();
  await checkEvent("portfolio_interaction", { element_id: "replay.playback", action: "pause" });
  const at = events.length;
  await clickAndCheck(f, "experience.timeline.perseus");
  await page.getByRole("button", { name: "Play replay", exact: true }).click();
  await checkEvent("mission_replay_completed", { playback_speed: 4 }, at, 1, 15000);
  const afterCompletion = events.length;
  await page.getByRole("button", { name: "Replay from start", exact: true }).click();
  await checkEvent("portfolio_interaction", { element_id: "replay.playback", action: "restart" }, afterCompletion);

  await page.setViewportSize({ width: 390, height: 844 });
  const mini = page.locator("div").filter({ has: page.getByRole("slider", { name: "Scrub the mini timeline" }) }).last();
  await mini.click();
  await checkEvent("portfolio_interaction", { element_id: "replay.timeline.mini-scrubber", interaction_kind: "gesture" });
  for (const id of Object.keys(experiences)) await clickAndCheck(f, `experience.mobile.${id}`, { experience_id: id });
  await checkEvent("experience_view", { experience_id: "wisc-auto" });
  await clickAndCheck(f, "experience.inspector.mobile.next");
  await clickAndCheck(f, "experience.inspector.mobile.previous");
});

test("presentation opening, dwell-based slide views, boundaries, completion and return clicks", async (t) => {
  const f = await setup(t);
  const { page, events, checkEvent } = f;
  await page.goto(origin + presentation);
  await checkEvent("presentation_opened", { presentation_id: "drone-range-ekf" });
  await checkEvent("presentation_slide_viewed", { slide_number: 1, furthest_slide_reached: 1, total_slides: 39 });
  await page.getByRole("button", { name: "Previous slide" }).click();
  await checkEvent("portfolio_interaction", { element_id: "presentation.button.previous", changed: false, slide_number: 1 });
  await page.getByRole("button", { name: "Next slide" }).click();
  await checkEvent("portfolio_interaction", { element_id: "presentation.button.next", from_slide: 1, slide_number: 2 });
  await checkEvent("presentation_slide_viewed", { slide_number: 2, furthest_slide_reached: 2 });
  await page.keyboard.press("ArrowLeft");
  await checkEvent("portfolio_interaction", { element_id: "presentation.shortcut.previous", slide_number: 1, interaction_kind: "shortcut" });
  await page.keyboard.press("ArrowRight");
  await checkEvent("portfolio_interaction", { element_id: "presentation.shortcut.next", slide_number: 2, interaction_kind: "shortcut" });
  assert.equal(events.filter((event) => event.event === "presentation_slide_viewed" && event.properties.slide_number === 1).length, 1);
  await page.locator("#slide-39").evaluate((slide) => slide.scrollIntoView({ block: "center" }));
  await checkEvent("presentation_completed", { slide_number: 39, furthest_slide_reached: 39 });
  await clickAndCheck(f, "presentation.back-to-projects.footer", { destination: "/#projects" });
  await page.goto(origin + presentation);
  await clickAndCheck(f, "presentation.back-to-projects.header", { destination: "/#projects" });
});

test("consent, revocation, and reloads prevent capture; consent itself is excluded", async (t) => {
  const f = await setup(t, { requireConsent: true });
  const { page, events, checkEvent, sdkRequests } = f;
  await page.goto(origin);
  const preferences = page.locator("[data-analytics-privacy] summary");
  await preferences.click();
  const choice = page.locator("[data-analytics-choice]");
  assert.match(await choice.innerText(), /Allow analytics/);
  assert.equal(sdkRequests(), 0);
  assert.equal(events.length, 0);
  await choice.click();
  await checkEvent("$pageview", {});
  await clickAndCheck(f, "nav.desktop.contact");
  const beforeOptOut = events.length;
  await choice.click();
  await page.waitForLoadState("load");
  await control(page, "nav.desktop.projects").click();
  await page.reload();
  await control(page, "nav.desktop.awards").click();
  await delay(350);
  assert.equal(events.length, beforeOptOut);
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), preference), "denied");
  assert.equal(sdkRequests(), 1);
});

test("Global Privacy Control blocks the config and SDK", async (t) => {
  const f = await setup(t, { gpc: true });
  await f.page.goto(origin + presentation);
  await f.page.getByRole("button", { name: "Next slide" }).click();
  assert.equal(f.configRequests(), 0);
  assert.equal(f.sdkRequests(), 0);
  assert.equal(f.events.length, 0);
});

test("revocation drops events queued during SDK startup", async (t) => {
  const f = await setup(t, { slowSdk: true });
  await f.page.goto(origin, { waitUntil: "domcontentloaded" });
  await f.page.locator("[data-analytics-privacy] summary").click();
  await control(f.page, "nav.desktop.projects").click();
  await f.page.locator("[data-analytics-choice]").click();
  f.releaseSdk();
  await f.page.waitForLoadState("load");
  assert.equal(f.events.length, 0);
});
