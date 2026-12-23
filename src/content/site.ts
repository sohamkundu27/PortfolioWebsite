// Single source of truth for every fact on the site. Components only handle layout —
// nothing here should be invented; every number traces back to a repo, a README, or a
// committed metrics file. See the redesign report for provenance notes.

export interface PortfolioLink {
  id: string;
  label: string;
  href: string;
}

export const person = {
  name: "Soham Kundu",
  degrees: "Computer Engineering + Computer Science",
  shortDegrees: "CE + CS",
  university: "UW–Madison",
  gradDate: "May 2028",
  location: "AUSTIN, TX",
  email: "sohamkundu2704@gmail.com",
  headshot: "/assets/sohamheadshot.jpeg",
};

export const heroLabel = "ROBOTICS · SYSTEMS · COMPUTER VISION";

export const socialLinks: PortfolioLink[] = [
  { id: "github", label: "GitHub", href: "https://github.com/sohamkundu27" },
  { id: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/sohamkundu27/" },
  { id: "email", label: "Email", href: "mailto:sohamkundu2704@gmail.com" },
];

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
  links?: PortfolioLink[];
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
    location: "Austin, Texas · On-site",
    description:
      "Y Combinator-backed defense tech startup building affordable counter-UAS guided micro-missile interceptors for military and homeland security applications.",
    tags: ["Robotics", "Embedded Systems", "Computer Vision", "Autonomous Systems"],
    links: [{ id: "company-site", label: "Company site", href: "https://www.perseusdefense.com" }],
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
      "At Mohit Gupta's WISION Lab, worked on ML-based multi-sensor fusion (LiDAR, RGB, radar) for autonomous driving in fog, targeting CVPR 2027. Currently on leave.",
    tags: ["Machine Learning", "Sensor Fusion", "LiDAR", "Computer Vision"],
    links: [{ id: "lab-site", label: "Lab site", href: "https://wisionlab.com/" }],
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
    description: "Real-time detection & tracking for autonomous drones. Received return offer.",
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
    description: "fipet.dev, 3,000+ downloads on the App Store. Financial Literacy Gamified.",
    tags: ["React Native", "Firebase", "LangGraph"],
    links: [
      { id: "fipet-dev", label: "fipet.dev", href: "https://fipet.dev" },
      { id: "linkedin", label: "LinkedIn", href: "https://linkedin.com/company/fipet" },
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
    description: "Built and shipped a RAG-based in-call assistant to production for member support workflows. Received return offer.",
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
      "Worked on CNN reconstruction, computer vision, and photon-level imaging in Andreas Velten's Computational Optics Group.",
    tags: ["Python", "CNNs", "Computer Vision", "Edge Computing"],
    links: [{ id: "lab-site", label: "Lab site", href: "https://www.compoptics.wisc.edu/" }],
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
      "Built EKF-based sensor fusion (LiDAR, radar, camera) for real-time lane, cone, and boundary detection using Python and ROS 2.",
    tags: ["Python", "ROS 2", "Sensor Fusion", "Computer Vision"],
    links: [{ id: "company-site", label: "Company site", href: "https://wisconsinautonomous.com" }],
    logo: "/assets/WAlogo.jpeg",
    logoTreatment: "fill",
  },
];

export interface ProjectItem {
  id: string;
  title: string;
  category: "robotics-cv" | "other";
  description: string;
  tags: string[];
  image: string;
  imageAlt: string;
  benchmark?: {
    scope: string;
    results: { label: string; value: string; context: string }[];
  };
  links: PortfolioLink[];
}

export const wisionSimulation: ProjectItem = {
  id: "wision-simulation",
  title: "Single-photon LiDAR and stereo simulation from CARLA scenes",
  category: "robotics-cv",
  description:
    "I built the simulation bridge for a UW-Madison WISION Lab project on perception in fog (we are targeting CVPR 2027). It turns CARLA driving scenes into physically based single-photon LiDAR and stereo-camera renders in Mitsuba 3, with exact ground truth for every pixel and every ray.",
  tags: ["Computer vision", "Simulation", "LiDAR", "Mitsuba", "CARLA", "UW-Madison WISION Lab"],
  image: "/images/wision-simulation/night-after.jpg",
  imageAlt: "A truck with lit headlights beside double yellow lines in the nighttime Mitsuba render",
  links: [{ id: "write-up", label: "Read write-up", href: "/projects/wision-simulation" }],
};

export const projects: ProjectItem[] = [
  wisionSimulation,
  {
    id: "slam",
    title: "Monocular Visual SLAM & Localization",
    category: "robotics-cv",
    description:
      "Monocular SLAM pipeline with ORB feature tracking, bag-of-words loop closure, and GTSAM pose-graph optimization.",
    tags: ["Python", "C++17", "OpenCV", "ORB", "GTSAM", "SLAM", "KITTI"],
    image: "/images/graded/slam-trajectory.jpg",
    imageAlt: "Oblique view of the optimized SLAM camera trajectory on KITTI sequence 00, surrounded by an illustrative point field",
    benchmark: {
      scope: "KITTI odometry sequence 00 · ground-truth scale",
      results: [
        { label: "Absolute Trajectory Error reduction", value: "67%", context: "C++ · 8.42 m → 2.78 m" },
        { label: "Translational drift", value: "1.25%", context: "Python · 1.59% → 1.25%" },
      ],
    },
    links: [
      { id: "code", label: "Code", href: "https://github.com/sohamkundu27/Monocular-Visual-SLAM-Localization" },
    ],
  },
  {
    id: "claimready",
    title: "ClaimReady",
    category: "other",
    description:
      "Architected an AI web app that uses YOLO11 and the Gemini API to generate home inventories for insurance claims. It cut claim valuation time from 20+ hours to under 2 minutes and served 1,000+ users.",
    tags: ["YOLO11", "Gemini API", "Supabase", "Docker", "AWS EC2"],
    image: "/images/graded/claimready.jpg",
    imageAlt: "Screenshot of the live ClaimReady web app",
    links: [
      { id: "live-site", label: "Live site", href: "https://www.useclaimready.ai" },
      { id: "code", label: "Code", href: "https://github.com/sohamkundu27/MadData25" },
    ],
  },
  {
    id: "robot-arm",
    title: "Voice-Controlled Robot Arm",
    category: "robotics-cv",
    description:
      "Built a voice-controlled 7-DOF KUKA iiwa in PyBullet. React Native commands pass through Flask and Whisper to a two-stage Claude planner that uses object poses and dimensions to plan grasps and collision-avoiding approaches. JSON actions execute via MCP using inverse kinematics and joint-space interpolation. Achieved sub-200 ms command response and 90% task completion across 200 trials in a six-object tabletop scene.",
    tags: ["LLM", "MCP", "Voice Recognition", "Python", "Real-time Systems"],
    image: "https://img.youtube.com/vi/ek3yyC_W1UA/maxresdefault.jpg",
    imageAlt: "Thumbnail from the voice-controlled robot arm demo video",
    links: [
      { id: "watch-demo", label: "Watch demo", href: "https://www.youtube.com/watch?v=ek3yyC_W1UA" },
      { id: "code", label: "Code", href: "https://github.com/sohamkundu27/UCBerkeleyAIHackathon" },
    ],
  },
  {
    id: "drone-ekf",
    title: "Monocular Drone Detection & Range EKF",
    category: "robotics-cv",
    description:
      "My drone sweeps back and forth while estimating the state of a second drone using only monocular vision. The sweep creates parallax, which lets us refine a size prior that started as a guess from existing data. An EKF fuses bearing and apparent-size cues into a 3D position, velocity and range estimate. The detector reaches 0.98 mAP50 in-domain. In a 200-run Monte Carlo simulation over 6 target behaviors, the filter reaches 4.0% RMS range error with 95% 2σ coverage under a tight size prior.",
    tags: ["YOLO26", "EKF", "Computer Vision", "NumPy", "Monte Carlo", "Sensor Fusion"],
    image: "/images/graded/drone-detection.jpg",
    imageAlt: "Real detector output on the DUT Anti-UAV test set, ground-truth box in green, prediction in red",
    links: [
      { id: "code", label: "Code", href: "https://github.com/sohamkundu27/drone-range-ekf" },
      { id: "slides", label: "Slides", href: "/presentations/drone-range-ekf/index.html" },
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
    links: [{ id: "code", label: "Code", href: "https://github.com/sohamkundu27/GIoTMS" }],
  },
];

export interface AwardItem {
  id: string;
  place: string;
  event: string;
  summary: string;
  detail: string;
  project?: "ClaimReady" | "FiPet" | "Robot Arm";
  links?: PortfolioLink[];
  // Path to /public/awards/<id>.webp, fetched by scripts/fetch-award-images.mjs
  // or added manually. Absent means the card renders a generated typographic
  // cover instead.
  image?: string;
  // "cover" (default) fills the frame, for photos. "contain" shows the whole
  // image on a light tile, for logos/wordmarks not meant to be cropped.
  imageFit?: "cover" | "contain";
  imagePosition?: string;
}

export const awards: AwardItem[] = [
  {
    id: "university-madness",
    place: "TOP 3",
    event: "University Madness Startup Pitch (DePaul)",
    summary: "Top 3 + Audience Favorite among 40 teams from 9 universities nationwide",
    detail: "ClaimReady placed third and won Audience Favorite in a nationwide pitch competition with 40 teams from 9 universities.",
    project: "ClaimReady",
    links: [
      { id: "article", label: "Article", href: "https://business.wisc.edu/centers/weinert/blog/uw-madisons-claimready-takes-home-audience-favorite-award-and-third-place-at-depaul-universitys-pitch-madness-competition/" },
      { id: "live-site", label: "Live site", href: "https://www.useclaimready.ai" },
    ],
    image: "/awards/university-madness.webp",
  },
  {
    id: "maddata25",
    place: "1ST",
    event: "MadData25 Hackathon",
    summary: "24-hr hackathon, 1st place + best presentation",
    detail: "24-hr hackathon, 30+ teams, 120+ competitors, 1st place + best presentation (ClaimReady)",
    project: "ClaimReady",
    links: [
      { id: "article", label: "Article", href: "https://devpost.com/software/claimready" },
      { id: "live-site", label: "Live site", href: "https://www.useclaimready.ai" },
    ],
    image: "/awards/maddata25-first-place.webp",
    imagePosition: "center top",
  },
  {
    id: "cal-hacks",
    place: "TOP 5",
    event: "Cal Hacks (UC Berkeley)",
    summary: "Top 5 with the voice-controlled robot arm",
    detail: "Top 5 at Cal Hacks, UC Berkeley's hackathon, June 2025 (Voice-Controlled Robot Arm)",
    project: "Robot Arm",
    links: [{ id: "video", label: "Video", href: "https://www.youtube.com/watch?v=ek3yyC_W1UA" }],
    image: "/awards/cal-hacks.webp",
  },
  {
    id: "fetch-defeat-the-odds",
    place: "FINALIST",
    event: "Fetch Defeat the Odds Pitch Competition",
    summary: "One of 5 finalists in a nationwide student pitch competition",
    detail: "Selected as one of five finalists in Fetch's 2025 nationwide pitch competition for college entrepreneurs. Pitched ClaimReady at the UMass Club in Boston on September 19, 2025.",
    project: "ClaimReady",
    links: [
      { id: "article", label: "Article", href: "https://business.fetch.com/newsroom/meet-the-2025-defeat-the-odds-pitch-competition-finalists-2" },
      { id: "live-site", label: "Live site", href: "https://www.useclaimready.ai" },
    ],
    image: "/awards/fetch-defeat-the-odds.webp",
  },
  {
    id: "startingblock",
    place: "SELECTED",
    event: "StartingBlock Level Set Accelerator",
    summary: "Accelerator for FiPet",
    detail: "Accelerator to validate and strengthen FiPet's business model",
    project: "FiPet",
    links: [{ id: "live-site", label: "Live site", href: "https://fipet.dev" }],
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
    links: [
      { id: "competition", label: "Competition", href: "https://luma.com/vroi9646" },
      { id: "live-site", label: "Live site", href: "https://fipet.dev" },
    ],
    image: "/awards/transcend.webp",
  },
  {
    id: "badger-launchpad",
    place: "TOP 3",
    event: "Badger Launchpad Startup Pitch",
    summary: "Top 3 among 20+ UW–Madison teams",
    detail: "ClaimReady placed in the top 3 among 20+ UW–Madison teams.",
    project: "ClaimReady",
    links: [
      { id: "article", label: "Article", href: "https://www.linkedin.com/posts/activity-7318765475201458177-FNon" },
      { id: "live-site", label: "Live site", href: "https://www.useclaimready.ai" },
    ],
    image: "/assets/uwmadisonlogo.png",
    imageFit: "contain",
  },
];

export const siteUrl = "https://sohamkundu.dev";
