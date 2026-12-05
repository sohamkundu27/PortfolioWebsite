// Single source of truth for every fact on the site. Components only handle layout —
// nothing here should be invented; every number traces back to a repo, a README, or a
// committed metrics file. See the redesign report for provenance notes.

export interface SocialLink {
  label: string;
  href: string;
}

export const person = {
  name: "Soham Kundu",
  affiliation: "CE + CS @ UW–Madison",
  gradDate: "May 2028",
  location: "AUSTIN, TX",
  email: "sohamkundu2704@gmail.com",
  headshot: "/assets/sohamheadshot.jpeg",
};

export const heroLabel = "[ PERCEPTION · AUTONOMY · ENGINEER ]";
export const heroTagline = "Teaching drones and cars to see.";

export const socialLinks: SocialLink[] = [
  { label: "GitHub", href: "https://github.com/sohamkundu27" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/sohamkundu27/" },
  { label: "Email", href: "mailto:sohamkundu2704@gmail.com" },
];

// YOLO11n detection on /assets/sohamheadshot.jpeg, class "person".
// Box in pixel xyxy on an 800x800 source image.
export const heroDetection = {
  model: "yolo11n",
  classLabel: "SOHAM KUNDU",
  trackId: "001",
  confidence: 1.0,
  box: {
    leftPct: 12.572,
    topPct: 6.778,
    widthPct: 75.916,
    heightPct: 92.662,
  },
};

export interface StatItem {
  id: string;
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
  sub: string;
}

export const stats: StatItem[] = [
  {
    id: "fipet-downloads",
    value: 3000,
    suffix: "+",
    label: "App Store downloads",
    sub: "FiPet",
  },
  {
    id: "arm-latency",
    value: 200,
    prefix: "<",
    suffix: "ms",
    label: "Command latency",
    sub: "Voice-controlled robot arm",
  },
  {
    id: "claimready-users",
    value: 1000,
    suffix: "+",
    label: "Users",
    sub: "ClaimReady",
  },
  {
    id: "claimready-valuation",
    value: 2,
    suffix: " min",
    label: "Valuation turnaround",
    sub: "ClaimReady",
  },
  {
    id: "maddata",
    value: 120,
    prefix: "1ST OF ",
    suffix: "+",
    label: "MadData25 Hackathon",
    sub: "24 hr · 30+ teams · best presentation",
  },
];

export interface ExperienceLink {
  label: string;
  href: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  position: string;
  start: string; // "MON YYYY"
  end: string; // "MON YYYY" or "NOW"
  employmentType: string;
  location: string;
  description: string;
  tags: string[];
  links?: ExperienceLink[];
  logo: string;
  // "fill": logo artwork is already a square brand tile — show it edge-to-edge,
  // no backdrop. "card": logo has a transparent/white background or isn't
  // square — show it on a light tile with padding so it stays legible.
  logoTreatment: "fill" | "card";
}

export const experience: ExperienceItem[] = [
  {
    id: "perseus",
    company: "PERSEUS DEFENSE (YC S25)",
    position: "SOFTWARE ENGINEER INTERN",
    start: "JAN 2027",
    end: "MAY 2027",
    employmentType: "Internship",
    location: "Buda, Texas · On-site",
    description:
      "Y Combinator-backed defense tech startup building affordable counter-UAS guided micro-missile interceptors for military and homeland security applications.",
    tags: ["Robotics", "Embedded Systems", "Computer Vision", "Autonomous Systems"],
    links: [{ label: "Company site", href: "https://www.perseusdefense.com" }],
    logo: "/assets/PerseusDefenseLogo.png",
    logoTreatment: "fill",
  },
  {
    id: "wision",
    company: "WISION LAB",
    position: "UNDERGRADUATE RESEARCHER",
    start: "SEP 2026",
    end: "DEC 2026",
    employmentType: "Part-time",
    location: "Madison, Wisconsin · On-site",
    description:
      "Mohit Gupta's WISION Lab — ML-based multi-sensor fusion (LiDAR, RGB, radar) for autonomous driving in fog.",
    tags: ["Machine Learning", "Sensor Fusion", "LiDAR", "Computer Vision"],
    links: [
      { label: "Lab site", href: "https://wisionlab.com/" },
      { label: "Sensor fusion code", href: "https://github.com/sohamkundu27/sensor-fusion" },
    ],
    logo: "/assets/uwmadisonlogo.png",
    logoTreatment: "card",
  },
  {
    id: "honeywell",
    company: "HONEYWELL AEROSPACE",
    position: "MACHINE LEARNING INTERN",
    start: "MAY 2026",
    end: "AUG 2026",
    employmentType: "Internship",
    location: "United States · On-site",
    description: "Real-time detection & tracking for autonomous drones — ROS 2, NVIDIA Jetson AGX Orin.",
    tags: ["Computer Vision", "Robotics", "ROS 2", "NVIDIA Jetson AGX Orin"],
    logo: "/assets/honeywellogo.png",
    logoTreatment: "fill",
  },
  {
    id: "fipet",
    company: "FIPET",
    position: "CO-FOUNDER",
    start: "AUG 2025",
    end: "APR 2026",
    employmentType: "Full-time",
    location: "San Francisco, California · Remote",
    description: "fipet.dev — 3,000+ downloads on the App Store.",
    tags: ["React Native", "Firebase", "LangGraph"],
    links: [
      { label: "fipet.dev", href: "https://fipet.dev" },
      { label: "LinkedIn", href: "https://linkedin.com/company/fipet" },
    ],
    logo: "/assets/FipetLogo.jpeg",
    logoTreatment: "fill",
  },
  {
    id: "bcbs",
    company: "BLUE CROSS BLUE SHIELD",
    position: "SOFTWARE ENGINEER INTERN",
    start: "MAY 2025",
    end: "AUG 2025",
    employmentType: "Internship",
    location: "United States · On-site",
    description: "Built and shipped a RAG-based in-call assistant to production for member support workflows.",
    tags: ["Python", "RAG", "Azure OpenAI"],
    logo: "/assets/BCBSLOGO.png",
    logoTreatment: "card",
  },
  {
    id: "compoptics",
    company: "COMPUTATIONAL OPTICS GROUP",
    position: "UNDERGRADUATE RESEARCHER",
    start: "DEC 2024",
    end: "APR 2025",
    employmentType: "Part-time",
    location: "Madison, Wisconsin · On-site",
    description:
      "Andreas Velten's Computational Optics Group — CNN reconstruction, computer vision, photon-level imaging, edge deployment optimization.",
    tags: ["Python", "CNNs", "Computer Vision", "Edge Computing"],
    links: [{ label: "Lab site", href: "https://www.compoptics.wisc.edu/" }],
    logo: "/assets/uwmadisonlogo.png",
    logoTreatment: "card",
  },
  {
    id: "wisc-auto",
    company: "WISCONSIN AUTONOMOUS",
    position: "SOFTWARE ENGINEER INTERN",
    start: "MAY 2024",
    end: "NOV 2024",
    employmentType: "Part-time",
    location: "Madison, Wisconsin · On-site",
    description:
      "Built EKF-based sensor fusion (LiDAR, radar, camera) for real-time lane, cone, and boundary detection — Python, ROS 2.",
    tags: ["Python", "ROS 2", "Sensor Fusion", "Computer Vision"],
    logo: "/assets/WAlogo.jpeg",
    logoTreatment: "fill",
  },
];

export interface ProjectLink {
  label: string;
  href: string;
}

export interface ProjectStat {
  label: string;
  value: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: "robotics-cv" | "other";
  description: string;
  tags: string[];
  image: string;
  imageAlt: string;
  projectStats?: ProjectStat[];
  links: ProjectLink[];
}

export const projects: ProjectItem[] = [
  {
    id: "slam",
    title: "Monocular Visual SLAM & Localization",
    category: "robotics-cv",
    description:
      "Monocular SLAM pipeline with ORB feature tracking, bag-of-words loop closure, and GTSAM pose-graph optimization. Benchmarked on KITTI odometry sequence 00 using ground-truth-scaled evaluation.",
    tags: ["Python", "C++17", "OpenCV", "ORB", "GTSAM", "SLAM", "KITTI"],
    image: "/images/graded/slam-trajectory.jpg",
    imageAlt: "Oblique view of the optimized SLAM camera trajectory on KITTI sequence 00, surrounded by an illustrative point field",
    projectStats: [
      { label: "ATE RMSE", value: "2.70 m" },
      { label: "ATE REDUCTION", value: "68.0%" },
      { label: "LOOP CLOSURES", value: "30" },
      { label: "DISTANCE", value: "3.72 km" },
    ],
    links: [
      { label: "Code", href: "https://github.com/sohamkundu27/Monocular-Visual-SLAM-Localization" },
    ],
  },
  {
    id: "claimready",
    title: "ClaimReady",
    category: "other",
    description: "Insurance AI app using YOLO11 and the Gemini API cut home-inventory valuation to 2 minutes for 1,000+ users.",
    tags: ["YOLO11", "Gemini API", "Supabase", "Docker", "AWS EC2"],
    image: "/images/graded/claimready.jpg",
    imageAlt: "Screenshot of the live ClaimReady web app",
    links: [
      { label: "Live site", href: "https://www.useclaimready.ai" },
      { label: "Code", href: "https://github.com/sohamkundu27/MadData25" },
    ],
  },
  {
    id: "robot-arm",
    title: "Voice-Controlled Robot Arm",
    category: "robotics-cv",
    description:
      "Voice-controlled robot arm driven by an LLM over MCP, achieving sub-200 ms command response. Speech from a React Native app is transcribed with Whisper, planned by a two-stage Claude pipeline — one pass reasons over the scene, the next emits a strict move/grip action list — and executed on a PyBullet-simulated KUKA iiwa arm through an MCP tool server.",
    tags: ["LLM", "MCP", "Voice Recognition", "Python", "Real-time Systems"],
    image: "https://img.youtube.com/vi/ek3yyC_W1UA/maxresdefault.jpg",
    imageAlt: "Thumbnail from the voice-controlled robot arm demo video",
    links: [
      { label: "Watch demo", href: "https://www.youtube.com/watch?v=ek3yyC_W1UA" },
      { label: "Code", href: "https://github.com/sohamkundu27/UCBerkeleyAIHackathon" },
    ],
  },
  {
    id: "drone-ekf",
    title: "Monocular Drone Detection & Range EKF",
    category: "robotics-cv",
    description:
      "YOLO26s drone detector (vs. bird/airplane/helicopter hard negatives) feeding a hand-written 13-state iterated EKF that fuses bearing and apparent-size cues into 3D position, velocity and range. 0.98 mAP50 in-domain; 4.0% RMS range error at 95% 2σ coverage with a tight size prior, 200-run Monte Carlo simulation. Documents its own failure modes — cross-dataset recall drops to 0.29, and the filter is overconfident with a non-manoeuvring camera.",
    tags: ["YOLO26", "EKF", "Computer Vision", "NumPy", "Monte Carlo", "Sensor Fusion"],
    image: "/images/graded/drone-detection.jpg",
    imageAlt: "Real detector output on the DUT Anti-UAV test set, ground-truth box in green, prediction in red",
    projectStats: [
      { label: "DUT mAP50", value: "0.979" },
      { label: "RANGE RMS", value: "4.0%" },
      { label: "2σ COVERAGE", value: "95%" },
    ],
    links: [
      { label: "Code", href: "https://github.com/sohamkundu27/drone-range-ekf" },
      { label: "Slides", href: "/presentations/drone-range-ekf/index.html" },
    ],
  },
  {
    id: "greenhouse",
    title: "Greenhouse IoT Monitoring System",
    category: "other",
    description: "Greenhouse IoT monitor on Raspberry Pi and Azure IoT Hub streamed 10,000+ daily sensor datapoints.",
    tags: ["Raspberry Pi", "Python", "Azure IoT Hub", "Django", "React", "Docker"],
    image: "/images/graded/greenhouse.jpg",
    imageAlt: "Greenhouse IoT monitoring hardware",
    links: [{ label: "Code", href: "https://github.com/sohamkundu27/GIoTMS" }],
  },
];

export interface AwardItem {
  id: string;
  place: string;
  event: string;
  summary: string;
  detail: string;
  project?: "ClaimReady" | "FiPet" | "Robot Arm";
  link?: string;
  // Path to /public/awards/<id>.webp, fetched by scripts/fetch-award-images.mjs
  // or added manually. Absent means the card renders a generated typographic
  // cover instead.
  image?: string;
  // "cover" (default) fills the frame, for photos. "contain" shows the whole
  // image on a light tile, for logos/wordmarks not meant to be cropped.
  imageFit?: "cover" | "contain";
}

export const awards: AwardItem[] = [
  {
    id: "maddata25",
    place: "1ST",
    event: "MadData25 Hackathon",
    summary: "24-hr hackathon — 1st place + best presentation",
    detail: "24-hr hackathon, 30+ teams, 120+ competitors — 1st place + best presentation (ClaimReady)",
    project: "ClaimReady",
    link: "https://devpost.com/sohamkundu2704",
    image: "/awards/maddata25.webp",
  },
  {
    id: "university-madness",
    place: "TOP 3",
    event: "University Madness Startup Pitch (DePaul)",
    summary: "Top 3 + Audience Favorite among 40 teams from 9 universities nationwide",
    detail: "ClaimReady placed third and won Audience Favorite in a nationwide pitch competition with 40 teams from 9 universities.",
    project: "ClaimReady",
    link: "https://business.wisc.edu/centers/weinert/blog/uw-madisons-claimready-takes-home-audience-favorite-award-and-third-place-at-depaul-universitys-pitch-madness-competition/",
    image: "/awards/university-madness.webp",
  },
  {
    id: "badger-launchpad",
    place: "TOP 3",
    event: "Badger Launchpad Startup Pitch",
    summary: "Competed against 20+ UW–Madison teams",
    detail: "Competed against 20+ UW–Madison teams (ClaimReady)",
    project: "ClaimReady",
    link: "https://www.linkedin.com/posts/activity-7318765475201458177-FNon?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEtjxmYBxAK3A_LeiJUpVyZJVtaqUvacUvA",
    image: "/assets/uwmadisonlogo.png",
    imageFit: "contain",
  },
  {
    id: "fetch-defeat-the-odds",
    place: "FINALIST",
    event: "Fetch Defeat the Odds Pitch Competition",
    summary: "One of 5 finalists in a nationwide student pitch competition",
    detail: "Selected as one of five finalists in Fetch's 2025 nationwide pitch competition for college entrepreneurs. Pitched ClaimReady at the UMass Club in Boston on September 19, 2025.",
    project: "ClaimReady",
    link: "https://business.fetch.com/newsroom/meet-the-2025-defeat-the-odds-pitch-competition-finalists-2",
    image: "/awards/fetch-defeat-the-odds.webp",
  },
  {
    id: "startingblock",
    place: "SELECTED",
    event: "StartingBlock Level Set Accelerator",
    summary: "6-week pre-accelerator to strengthen FiPet",
    detail: "6-week pre-accelerator to validate and strengthen FiPet's business model",
    project: "FiPet",
    image: "/awards/startingblock.webp",
    imageFit: "contain",
  },
  {
    id: "transcend",
    place: "TOP 5",
    event: "Transcend UW Pitch Competition",
    summary: "Top 5 out of 70 teams with FiPet",
    detail: "FiPet was selected as one of five finalists out of 70 teams.",
    project: "FiPet",
    image: "/awards/transcend.webp",
  },
  {
    id: "cal-hacks",
    place: "TOP 5",
    event: "Cal Hacks (UC Berkeley)",
    summary: "Top 5 with the voice-controlled robot arm",
    detail: "Top 5 at Cal Hacks, UC Berkeley's hackathon — June 2025 (Voice-Controlled Robot Arm)",
    project: "Robot Arm",
    link: "https://www.youtube.com/watch?v=ek3yyC_W1UA",
    image: "/awards/cal-hacks.webp",
  },
];

export const siteUrl = "https://sohamkundu.dev";
