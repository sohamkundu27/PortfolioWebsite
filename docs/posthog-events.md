<<<<<<<< HEAD:docs/posthog-events.md
# PostHog event inventory

These names appear in the private PostHog project when analytics is permitted. A
========
# Portfolio analytics event inventory

These names describe the vendor-neutral event contract for a future provider. A
>>>>>>>> origin/main:docs/analytics-events.md
project card click and an action on a link inside it are separate names. Each
action emits only its most specific event. External destinations are
identified by their event names, with no URL or user input in custom payloads.

- **Navigation** — `nav_experience`, `nav_projects`, `nav_awards`, `nav_contact`, `nav_menu_open`, `nav_menu_close`, `nav_back-to-top`
- **Hero buttons** — `social_github`, `social_linkedin`, `social_email`
- **Contact buttons** — `contact_github`, `contact_linkedin`, `contact_email`
- **Project cards** — `project_slam`, `project_claimready`, `project_robot-arm`, `project_drone-ekf`, `project_greenhouse`
- **Monocular Visual SLAM & Localization links** — `project_slam_link_code`
- **ClaimReady links** — `project_claimready_link_live_site`, `project_claimready_link_code`
- **Voice-Controlled Robot Arm links** — `project_robot-arm_link_watch_demo`, `project_robot-arm_link_code`
- **Monocular Drone Detection & Range EKF links** — `project_drone-ekf_link_code`, `project_drone-ekf_link_slides`
- **Greenhouse IoT Monitoring System links** — `project_greenhouse_link_code`
- **PERSEUS DEFENSE (YC S25)** — `experience_perseus_timeline`, `experience_perseus_mobile_card`, `experience_perseus_pose_graph`, `experience_perseus_link_company_site`
- **WISION LAB** — `experience_wision_timeline`, `experience_wision_mobile_card`, `experience_wision_pose_graph`, `experience_wision_link_lab_site`
- **HONEYWELL AEROSPACE** — `experience_honeywell_timeline`, `experience_honeywell_mobile_card`, `experience_honeywell_pose_graph`
- **FIPET** — `experience_fipet_timeline`, `experience_fipet_mobile_card`, `experience_fipet_pose_graph`, `experience_fipet_link_fipet_dev`, `experience_fipet_link_linkedin`
- **BLUE CROSS BLUE SHIELD** — `experience_bcbs_timeline`, `experience_bcbs_mobile_card`, `experience_bcbs_pose_graph`
- **COMPUTATIONAL OPTICS GROUP** — `experience_compoptics_timeline`, `experience_compoptics_mobile_card`, `experience_compoptics_pose_graph`, `experience_compoptics_link_lab_site`
- **WISCONSIN AUTONOMOUS** — `experience_wisc-auto_timeline`, `experience_wisc-auto_mobile_card`, `experience_wisc-auto_pose_graph`
- **Mission Replay** — `replay_play`, `replay_pause`, `replay_restart`, `replay_previous`, `replay_next`, `replay_speed_1`, `replay_speed_2`, `replay_speed_4`, `replay_jump_now_transport`, `replay_jump_now_timeline`, `replay_scrubber`, `timeline_mini_scrub`, `timeline_playhead_drag`, `timeline_playhead_pause`
- **Shared tags disclosure** — `experience_shared_tags_expand`, `experience_shared_tags_collapse`
- **Shared-edge inspection** — `experience_shared_edge_wisc-auto_to_compoptics`, `experience_shared_edge_wisc-auto_to_bcbs`, `experience_shared_edge_wisc-auto_to_honeywell`, `experience_shared_edge_wisc-auto_to_wision`, `experience_shared_edge_wisc-auto_to_perseus`, `experience_shared_edge_compoptics_to_bcbs`, `experience_shared_edge_compoptics_to_honeywell`, `experience_shared_edge_compoptics_to_wision`, `experience_shared_edge_compoptics_to_perseus`, `experience_shared_edge_honeywell_to_wision`, `experience_shared_edge_honeywell_to_perseus`, `experience_shared_edge_wision_to_perseus`
- **University Madness Startup Pitch (DePaul)** — `award_university-madness_flip`, `award_university-madness_link`
- **MadData25 Hackathon** — `award_maddata25_flip`, `award_maddata25_link`
- **Cal Hacks (UC Berkeley)** — `award_cal-hacks_flip`, `award_cal-hacks_link`
- **Fetch Defeat the Odds Pitch Competition** — `award_fetch-defeat-the-odds_flip`, `award_fetch-defeat-the-odds_link`
- **StartingBlock Level Set Accelerator** — `award_startingblock_flip`
- **Transcend UW Pitch Competition** — `award_transcend_flip`
- **Badger Launchpad Startup Pitch** — `award_badger-launchpad_flip`, `award_badger-launchpad_link`
- **Slideshow** — `slideshow_arrow_next`, `slideshow_arrow_previous`, `slideshow_keyboard_next`, `slideshow_keyboard_previous`, `slideshow_back_to_projects_header`, `slideshow_back_to_projects_footer`
<<<<<<<< HEAD:docs/posthog-events.md
- **Analytics preferences** — `analytics_preferences_open`, `analytics_preferences_close`, `analytics_posthog_privacy_statement`
========
>>>>>>>> origin/main:docs/analytics-events.md
- **Section reached** — `section_view_top`, `section_view_experience`, `section_view_projects`, `section_view_awards`, `section_view_contact`, `section_view_footer`, `section_view_slideshow`
- **Scroll depth** — `scroll_depth_10_percent`, `scroll_depth_25_percent`, `scroll_depth_50_percent`, `scroll_depth_75_percent`, `scroll_depth_90_percent`, `scroll_depth_100_percent`

Section events fire after one second in the central viewport, once per section
per page visit. The footer uses the full viewport because it sits at the page end. Scroll thresholds fire once per page visit, on either page.
Scrub events are limited to one per control per 750 ms, and shared-edge
inspection requires a brief dwell and fires once per edge per page visit.

The slide viewer currently has no fullscreen control. Slide clicks, consent
<<<<<<<< HEAD:docs/posthog-events.md
choices, and resume downloads have no custom events. PostHog also receives
`$pageview` and `$pageleave`; the latter includes `engaged_seconds`.
Session recording and autocapture are disabled.
========
choices, and resume downloads have no custom events. No analytics provider
currently collects these events.
>>>>>>>> origin/main:docs/analytics-events.md
