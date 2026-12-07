# Portfolio analytics

The home page and the [Drone Range EKF presentation](https://sohamkundu.dev/presentations/drone-range-ekf/index.html) use the same consent-gated PostHog client. These events are sent to the existing US project.

## Audit of the previous implementation

- The home page already tracked header navigation, social and contact actions, some experience and replay controls, project cards and links, award flips and links, section views, and scroll thresholds. The independent slide viewer tracked its navigation and return links.
- Project clicks were delegated to the entire article, which grouped opens and closes and could include clicks that did neither. Award flips lacked an action property. Timeline scrub capture suppressed separate gestures within 750 ms, and the mini timeline had two potential capture paths.
- Skip to Content, Escape to close the mobile menu, destination context for inspector navigation, replay completion, view duration by project, and presentation opens, slide views, progress and completion were missing. The old inventory still listed shared-tag controls, shared-edge inspection and Jump to NOW controls removed from the live replay.
- The header monogram is decorative. Footer actions are Back to Top and Privacy. The email controls in the hero and contact sections copy the address, and there are currently no mailto activations. The current mobile experience panel remains open when its selected card is reselected. Selecting a different card expands it and collapses the prior card. The mobile awards board is a native horizontal scroll row with one DOM card per award. It has no navigation arrows, cloned cards, or automatic advance.

## Event inventory

Every event includes `page_path`, `page_id` (a random identifier for the current document), `device_type`, `browser`, `$host`, `$referrer` (origin only or `$direct`), `$referring_domain`, and `portfolio_country` and `portfolio_region` when available. The ISO subdivision uses a value such as `US-TX`. Each interaction also has `element_id`, `element_name`, `element_type`, `section`, `action`, and `interaction_kind`. The latter is `click` for a direct activation, including Enter or Space activating a native control, `shortcut` for a separately handled keyboard command, or `gesture` for manual scrubbing and carousel movement. `input_method` is included where captured. Content interactions carry their corresponding `project_id` and `project_name`, `award_id` and `award_name`, or `experience_id` and `experience_name`. Links add `destination` and `destination_type`. Navigation buttons add an internal destination. The copy buttons use the label `email` as their destination.

- **`$pageview`** fires once per measured document, including direct entry to the presentation.
- **`$pageleave`** fires on the first page hide associated with leaving the document. It includes elapsed `duration_seconds`, visible-tab `foreground_seconds`, and `engaged_seconds`. The engaged clock counts visible time up to 30 seconds after page entry, returning to the tab, a pointer press, a keypress or a scroll. Abrupt exits can lose the final beacon. A document restored from the browser's back-forward cache keeps its existing page ID and does not produce a second page view or leave.
- **`portfolio_interaction`** records each direct activation, shortcut or committed gesture. The element catalog follows below.
- **`section_view`** fires once per section per document after one second in the viewport's central band. The footer uses the full viewport. Sections are `hero`, `experience`, `projects`, `awards`, `contact`, `footer`, and `presentation`.
- **`scroll_depth`** fires once per threshold per document. `depth_percent` is 10, 25, 50, 75, 90, or 100 percent of available vertical scroll distance. A jump past multiple thresholds records each crossed threshold.
- **`project_view`** fires once per project per document after the card is visible in the central viewport for 750 ms. Includes its project ID and name.
- **`project_engagement`** fires when a project is closed or the visitor leaves with it open. Includes its project ID, name and `foreground_seconds` while its details were open. Multiple cards can be open simultaneously, and time can include foreground reading elsewhere on the page.
- **`experience_view`** fires once per role per document after its inspector details are visible in the central viewport for 750 ms. Includes the experience ID and name. The initial and replay-selected roles can qualify when visible.
- **`mission_replay_completed`** fires when playback naturally reaches NOW, with `section` and `playback_speed`. Manual selections and scrubs do not complete a playback.
- **`presentation_opened`** fires once per document with `presentation_id = drone-range-ekf`.
- **`presentation_slide_viewed`** fires once per slide per document after 500 ms in the central band. It includes `presentation_id`, one-based `slide_number`, `total_slides`, and the highest `furthest_slide_reached` on that document so far. Fast scrolling can skip slide views.
- **`presentation_completed`** fires when the final slide qualifies as viewed. Its properties match a slide view. View counts by slide and counts of visitors reaching at least a slide are separate measurements.

### Interaction element IDs and actions

- **Header and accessibility** — `nav.desktop.{experience,projects,awards,contact}` and `nav.mobile.{experience,projects,awards,contact}` use `navigate`. Mobile navigation also sets `menu_closed` on the link's one interaction. `nav.mobile.menu` uses `open` and `close` (Escape is a shortcut). `nav.skip-to-content` and `footer.back-to-top` use `navigate`.
- **Hero and contact** — `hero.{github,linkedin}` and `contact.{github,linkedin}` use `open_link`. `hero.copy-email` and `contact.copy-email` use `copy_email` and count attempts to copy.
- **Projects** — `projects.<id>.open` and `projects.<id>.close` record the corresponding action. Escape records a close shortcut. A nested link only records `open_link`. IDs and links are `slam` (Code), `claimready` (Live site, Code), `robot-arm` (Watch demo, Code), `drone-ekf` (Code, Slides), and `greenhouse` (Code). IDs for those links are `projects.<id>.{live-site,code,watch-demo,slides}` as applicable.
- **Awards** — `awards.<id>.card` uses `open` and `close`. Opening a different card includes `closed_award_id` on the new open event. `awards.<id>.<link-id>` uses `open_link`. IDs and links are `university-madness` (Article, Live site), `maddata25` (Article, Live site), `cal-hacks` (Video), `fetch-defeat-the-odds` (Article, Live site), `startingblock` (Live site), `transcend` (Competition, Live site), and `badger-launchpad` (Article, Live site). Link IDs are `article`, `live-site`, `video`, and `competition`. `awards.carousel` uses `scroll`, with `direction=next|previous`, after a horizontal gesture moves the native scroller and settles. Programmatic movement and desktop card animation do not generate carousel interactions.
- **Experience** — `experience.timeline.<id>` and `experience.pose-graph.<id>` use `select`. `experience.mobile.<id>` uses `expand` or `select` and includes `collapsed_experience_id` when switching from another card. `experience.inspector.{desktop,mobile}.{previous,next}` includes the destination role and uses the named action. Roles and links are `perseus` (Company site), `wision` (Lab site), `honeywell`, `fipet` (fipet.dev, LinkedIn), `bcbs`, `compoptics` (Lab site), and `wisc-auto` (Company site). Links use `experience.<id>.{company-site,lab-site,fipet-dev,linkedin}` as applicable.
- **Mission Replay** — `replay.playback` uses `play`, `pause` and `restart` with `playback_speed`. `replay.{previous,next}` uses the named action, includes the selected role when available, and sets `changed`. `replay.speed.{1,2,4}` uses `speed`. `replay.scrubber`, `replay.timeline.mini-scrubber`, and `replay.timeline.playhead` use `scrub` for completed seeks and set `reached_now` when the target is in the current month. Clicks on the playhead also use `pause`. Playback keyboard commands share the corresponding replay control ID and use `interaction_kind=shortcut`.
- **Drone EKF presentation** — `presentation.button.{previous,next}` and `presentation.shortcut.{previous,next}` include `presentation_id`, `from_slide`, `slide_number` and `changed`. A press at either end is counted with `changed=false`. `presentation.back-to-projects.{header,footer}` uses `navigate`.
- **Privacy controls** — `footer.privacy` and `presentation.privacy` use `open` and `close`. `footer.posthog-privacy` and `presentation.posthog-privacy` use `open_link`. The consent choice itself is excluded from capture.

## Privacy and measurement limits

The SDK enables PostHog's existing `cookieless_mode: "always"`, with memory-only persistence and person profiles disabled. It uses the cookieless sentinel and lets PostHog perform its existing daily server-side hash. The site does not generate a browser fingerprint or persistent user ID. No analytics cookies, resume capture, automatic DOM capture, recordings, or consent-choice events are collected. The only local-storage write is the visitor's privacy preference. It persists across reloads and same-origin tabs. The apex and `www` origins have separate browser storage. Global Privacy Control stops capture on either origin. Regions subject to the existing consent gate and requests with an unknown country require opt-in. Application events contain an allowlist of properties and omit URL queries, referrer paths, clipboard contents and form data. Outbound events use immediate beacon delivery so navigation need not wait for analytics.

PostHog's cookieless hash uses project, day, network address, browser user agent and host. It can combine visitors who share a network and browser, or split a visitor across network, browser, device, domain or day. Use estimated **daily** uniques. A weekly sum of daily estimates measures visitor-days, and reliable returning-visitor counts are unavailable. A document ID can correlate clicks and dwell within a page and cannot tie two visits together. Prefer document duration over a cross-page session duration. The project must have **Enable cookieless tracking** enabled under **Settings → Project → Web analytics**. The public config endpoint can confirm the browser token and region, but this private project setting is only visible after signing in. Country and subdivision come from Vercel's coarse headers, since PostHog's cookieless server hash mode does not add GeoIP properties. Referrers with a suppressed origin are counted as direct or unknown.

- [PostHog cookieless tracking](https://posthog.com/tutorials/cookieless-tracking)
- [Vercel geographic headers](https://vercel.com/docs/headers/request-headers)

## Dashboard setup

Open the [existing dashboard](https://us.posthog.com/project/201277/dashboard/2463111). For each SQL tile below select **Add insight → SQL**, paste the query, run it, name it and save it to this dashboard. Set the dashboard date range to a period after this schema went live. Each query includes `{filters}` so the dashboard date filter applies. The old per-control event names remain available for historical analysis and are outside these queries. [PostHog SQL filters](https://posthog.com/docs/sql) · [Dashboard setup](https://posthog.com/docs/product-analytics/dashboards)

### Total clicks and unique visitors by element

Save the following as **Total clicks by element**, as a **Table**. It includes zero-click controls and sorts by actual click count. The `estimated_daily_visitors` column is a sum of distinct visitor-day pairs across the selected range. To get a standalone **Unique visitors by element** tile, save a copy sorted by `estimated_daily_visitors DESC, element_id ASC`. To get **Most clicked elements**, save a copy with `WHERE total_clicks > 0` before `ORDER BY`, then change `LIMIT 200` to `LIMIT 20`. Shortcuts and gestures appear in their own columns.

```sql
WITH
catalog AS (
    SELECT arrayJoin(splitByChar(' ', concat(
        'nav.desktop.experience nav.desktop.projects nav.desktop.awards nav.desktop.contact ',
        'nav.mobile.experience nav.mobile.projects nav.mobile.awards nav.mobile.contact nav.mobile.menu ',
        'nav.skip-to-content footer.back-to-top footer.privacy footer.posthog-privacy ',
        'hero.github hero.linkedin hero.copy-email contact.github contact.linkedin contact.copy-email ',
        'projects.slam.open projects.slam.close projects.slam.code ',
        'projects.claimready.open projects.claimready.close projects.claimready.live-site projects.claimready.code ',
        'projects.robot-arm.open projects.robot-arm.close projects.robot-arm.watch-demo projects.robot-arm.code ',
        'projects.drone-ekf.open projects.drone-ekf.close projects.drone-ekf.code projects.drone-ekf.slides ',
        'projects.greenhouse.open projects.greenhouse.close projects.greenhouse.code ',
        'awards.university-madness.card awards.university-madness.article awards.university-madness.live-site ',
        'awards.maddata25.card awards.maddata25.article awards.maddata25.live-site ',
        'awards.cal-hacks.card awards.cal-hacks.video ',
        'awards.fetch-defeat-the-odds.card awards.fetch-defeat-the-odds.article awards.fetch-defeat-the-odds.live-site ',
        'awards.startingblock.card awards.startingblock.live-site ',
        'awards.transcend.card awards.transcend.competition awards.transcend.live-site ',
        'awards.badger-launchpad.card awards.badger-launchpad.article awards.badger-launchpad.live-site awards.carousel ',
        'experience.timeline.perseus experience.timeline.wision experience.timeline.honeywell experience.timeline.fipet ',
        'experience.timeline.bcbs experience.timeline.compoptics experience.timeline.wisc-auto ',
        'experience.pose-graph.perseus experience.pose-graph.wision experience.pose-graph.honeywell experience.pose-graph.fipet ',
        'experience.pose-graph.bcbs experience.pose-graph.compoptics experience.pose-graph.wisc-auto ',
        'experience.mobile.perseus experience.mobile.wision experience.mobile.honeywell experience.mobile.fipet ',
        'experience.mobile.bcbs experience.mobile.compoptics experience.mobile.wisc-auto ',
        'experience.inspector.desktop.previous experience.inspector.desktop.next ',
        'experience.inspector.mobile.previous experience.inspector.mobile.next ',
        'experience.perseus.company-site experience.wision.lab-site experience.fipet.fipet-dev experience.fipet.linkedin ',
        'experience.compoptics.lab-site experience.wisc-auto.company-site ',
        'replay.playback replay.previous replay.next replay.speed.1 replay.speed.2 replay.speed.4 ',
        'replay.scrubber replay.timeline.mini-scrubber replay.timeline.playhead ',
        'presentation.button.previous presentation.button.next presentation.shortcut.previous presentation.shortcut.next ',
        'presentation.back-to-projects.header presentation.back-to-projects.footer presentation.privacy presentation.posthog-privacy'
    ))) AS element_id
),
activity AS (
    SELECT
        toString(properties.element_id) AS element_id,
        any(properties.element_name) AS element_name,
        countIf(properties.interaction_kind = 'click') AS clicks,
        uniqExactIf(tuple(toDate(timestamp), distinct_id), properties.interaction_kind = 'click') AS visitor_days,
        countIf(properties.interaction_kind = 'shortcut') AS shortcuts,
        countIf(properties.interaction_kind = 'gesture') AS gestures
    FROM events
    WHERE event = 'portfolio_interaction' AND {filters}
    GROUP BY element_id
)
SELECT
    catalog.element_id AS element_id,
    coalesce(nullIf(activity.element_name, ''), catalog.element_id) AS element_name,
    coalesce(activity.clicks, 0) AS total_clicks,
    coalesce(activity.visitor_days, 0) AS estimated_daily_visitors,
    coalesce(activity.shortcuts, 0) AS shortcuts,
    coalesce(activity.gestures, 0) AS gestures
FROM catalog
LEFT JOIN activity ON catalog.element_id = activity.element_id
ORDER BY total_clicks DESC, element_id ASC
LIMIT 200
```

### Project engagement ranking

```sql
SELECT properties.project_id AS project_id, any(properties.project_name) AS project,
       countIf(event = 'project_view') AS views,
       countIf(event = 'portfolio_interaction' AND properties.interaction_kind = 'click') AS clicks,
       countIf(event = 'portfolio_interaction' AND properties.action = 'open') AS opens,
       countIf(event = 'portfolio_interaction' AND properties.action = 'open_link') AS link_clicks,
       round(avgIf(toFloat64OrZero(toString(properties.foreground_seconds)), event = 'project_engagement'), 1) AS avg_open_foreground_seconds
FROM events
WHERE event IN ('project_view', 'portfolio_interaction', 'project_engagement')
  AND properties.project_id IS NOT NULL AND {filters}
GROUP BY project_id
ORDER BY clicks DESC
```

Save a copy sorted by `views DESC` for **Most viewed projects**.

### Award engagement ranking

```sql
SELECT properties.award_id AS award_id, any(properties.award_name) AS award,
       count() AS clicks, countIf(properties.action = 'open') AS opens,
       countIf(properties.action = 'close') AS closes,
       countIf(properties.action = 'open_link') AS link_clicks
FROM events
WHERE event = 'portfolio_interaction' AND properties.interaction_kind = 'click'
  AND properties.award_id IS NOT NULL AND {filters}
GROUP BY award_id
ORDER BY clicks DESC
```

### Experience engagement ranking

```sql
SELECT properties.experience_id AS experience_id, any(properties.experience_name) AS experience,
       countIf(event = 'experience_view') AS views,
       countIf(event = 'portfolio_interaction' AND properties.interaction_kind = 'click') AS clicks,
       countIf(event = 'portfolio_interaction' AND properties.action = 'open_link') AS link_clicks
FROM events
WHERE event IN ('experience_view', 'portfolio_interaction')
  AND properties.experience_id IS NOT NULL AND {filters}
GROUP BY experience_id
ORDER BY views DESC
```

### GitHub, LinkedIn and email conversions

```sql
SELECT properties.section AS section, properties.element_id AS control, count() AS clicks,
       uniqExact(tuple(toDate(timestamp), distinct_id)) AS visitor_days,
       uniqExact(properties.page_id) AS converting_page_views
FROM events
WHERE event = 'portfolio_interaction'
  AND properties.element_id IN ('hero.github', 'hero.linkedin', 'hero.copy-email', 'contact.github', 'contact.linkedin', 'contact.copy-email')
  AND {filters}
GROUP BY section, control
ORDER BY clicks DESC
```

### External link click-through rate

The denominator is measured page views for the source page. The numerator counts measured page documents with a click on each link. Multiple clicks on one document still increase `clicks`.

```sql
WITH pageviews AS (
    SELECT toString(properties.page_path) AS path, uniqExact(properties.page_id) AS views
    FROM events WHERE event = '$pageview' AND {filters} GROUP BY path
), links AS (
    SELECT toString(properties.page_path) AS path, properties.element_id AS control,
           any(properties.destination) AS destination, count() AS clicks,
           uniqExact(properties.page_id) AS clicked_pages
    FROM events
    WHERE event = 'portfolio_interaction' AND properties.destination_type = 'external' AND {filters}
    GROUP BY path, control
)
SELECT links.path AS page_path, links.control AS element_id, links.destination AS destination,
       links.clicks AS clicks, pageviews.views AS page_views,
       round(100.0 * links.clicked_pages / nullIf(pageviews.views, 0), 2) AS click_through_percent
FROM links LEFT JOIN pageviews ON links.path = pageviews.path
ORDER BY clicks DESC
```

### Drone EKF presentation engagement

```sql
SELECT
    countIf(event = 'presentation_opened') AS opens,
    countIf(event = 'presentation_completed') AS completions,
    round(100.0 * countIf(event = 'presentation_completed') / nullIf(countIf(event = 'presentation_opened'), 0), 2) AS completion_percent,
    countIf(event = 'portfolio_interaction' AND properties.element_id IN ('presentation.button.previous', 'presentation.button.next')) AS button_clicks,
    countIf(event = 'portfolio_interaction' AND properties.interaction_kind = 'shortcut') AS keyboard_steps,
    countIf(event = 'portfolio_interaction' AND properties.action = 'navigate') AS return_to_projects
FROM events WHERE properties.page_path = '/presentations/drone-range-ekf/index.html' AND {filters}
```

### Presentation slide drop-off

Save as a table or bar chart. `reached_at_least` is monotonic even when visitors jump past intermediate slides.

```sql
WITH progress AS (
    SELECT properties.page_id AS document,
           maxIf(toInt64OrZero(toString(properties.slide_number)), event = 'presentation_slide_viewed') AS furthest,
           groupUniqArrayIf(toInt64OrZero(toString(properties.slide_number)), event = 'presentation_slide_viewed') AS slides
    FROM events
    WHERE event IN ('presentation_opened', 'presentation_slide_viewed')
      AND properties.presentation_id = 'drone-range-ekf' AND {filters}
    GROUP BY document
)
SELECT number AS slide_number,
       countIf(has(slides, toInt64(number))) AS viewed,
       countIf(furthest >= number) AS reached_at_least,
       round(100.0 * countIf(furthest >= number) / nullIf(count(), 0), 2) AS percent_of_opens
FROM progress
ARRAY JOIN range(1, 40) AS number
GROUP BY number
ORDER BY number
```

### Geography, sources, device and browser

Create four **Trends** insights. Each uses `$pageview` → **Total count** → **Bar chart**. Add one event-property breakdown per tile.

- **Visitor country** uses `portfolio_country`.
- **Visitor region** uses `portfolio_region`.
- **Traffic sources** uses `$referring_domain` (Referring domain).
- **Device breakdown** uses `device_type`. Duplicate it as **Browser breakdown** using `browser` if browser mix should display on a separate tile.

### Scroll depth

Create a **Trends** insight using `scroll_depth` → **Total count** → **Bar chart** → breakdown `depth_percent`. Filter `page_path` to `/` for the homepage, or duplicate the tile and filter to the presentation path. Create **Section views** the same way using `section_view` and breakdown `section`.

### Daily and weekly visitor trends

Save this as **Daily visitor trends**. Save a second copy as **Weekly visitor trends** with `toStartOfWeek(timestamp, 1)` in place of the first `toDate(timestamp)`. Leave the date inside `tuple(...)` as a day to retain the meaning of visitor-days. Use a line chart with bucket on the x-axis, or a table.

```sql
SELECT toDate(timestamp) AS bucket, count() AS page_views,
       uniqExact(tuple(toDate(timestamp), distinct_id)) AS estimated_visitor_days
FROM events WHERE event = '$pageview' AND {filters}
GROUP BY bucket ORDER BY bucket
```

### Document duration and engaged time

```sql
SELECT properties.page_path AS page_path, count() AS measured_leaves,
       round(avg(toFloat64OrZero(toString(properties.duration_seconds))), 1) AS avg_duration_seconds,
       round(avg(toFloat64OrZero(toString(properties.foreground_seconds))), 1) AS avg_foreground_seconds,
       round(avg(toFloat64OrZero(toString(properties.engaged_seconds))), 1) AS avg_engaged_seconds
FROM events WHERE event = '$pageleave' AND properties.page_id IS NOT NULL AND {filters}
GROUP BY page_path ORDER BY measured_leaves DESC
```

Leave returning visitors off the dashboard. There is no stable cross-day identity in this configuration.

## Verification

Run `npm run lint`, `npm run build`, `npx tsc --noEmit` and `npm test`. The Playwright tests use the local production build and intercept the SDK and its event beacons so the tests do not affect analytics reporting. Install the Chromium test browser with `npx playwright install chromium` if needed. Verify the live production SDK separately by opening the Network panel, filtering for `posthog.com`, and inspecting the `/e/` or `/i/v0/e/` payloads for page views and interactions. In PostHog **Activity**, filter for the same event names and compare the selected element and action. Check opt-out on a fresh tab, after reload, and after navigation to the presentation.
