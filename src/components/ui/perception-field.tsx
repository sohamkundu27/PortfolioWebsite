// Decorative camera frustum and image-plane features, not measured project data.
// Rendered as SVG so the hero is present at first paint on every device.
const features = Array.from({ length: 48 }, (_, index) => {
  const row = Math.floor(index / 8);
  const column = index % 8;
  const u = (column + 0.6 + Math.sin(index * 4.7) * 0.2) / 8.2;
  const v = (row + 0.6 + Math.cos(index * 2.3) * 0.2) / 6.2;

  return {
    x: 880 + u * 600 - v * 40,
    y: 140 + u * 100 + v * (520 + u * 40),
    tracked: index % 7 === 0,
  };
});

export function PerceptionField() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <svg
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
        focusable="false"
      >
        <defs>
          <radialGradient id="perception-glow" cx="72%" cy="46%" r="60%">
            <stop stopColor="#006efe" stopOpacity="0.13" />
            <stop offset="1" stopColor="#006efe" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="perception-plane" x1="880" y1="140" x2="1440" y2="800" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3d8bff" stopOpacity="0.07" />
            <stop offset="1" stopColor="#3d8bff" stopOpacity="0.01" />
          </linearGradient>
          <clipPath id="perception-plane-clip">
            <path d="M880 140 1480 240 1440 800 840 660Z" />
          </clipPath>
        </defs>

        <path fill="url(#perception-glow)" d="M0 0H1600V1000H0Z" />

        {/* A perspective ground grid anchors the optical geometry. */}
        <g stroke="#8b9096" strokeWidth="0.75" opacity="0.13">
          {Array.from({ length: 13 }, (_, index) => (
            <path key={index} d={`M840 430 ${-1200 + index * 340} 1000`} />
          ))}
          {[500, 540, 590, 655, 740, 850, 990].map((y) => (
            <path key={y} d={`M0 ${y}H1600`} />
          ))}
        </g>

        {/* Rays from the optical center through two image planes. */}
        <g stroke="#3d8bff" strokeWidth="1">
          <path d="M400 540 880 140M400 540 1480 240M400 540 1440 800M400 540 840 660" opacity="0.24" />
          <path d="M664 320 994 375 972 683 642 606Z" opacity="0.3" strokeDasharray="4 9" />
          <path d="M880 140 1480 240 1440 800 840 660Z" fill="url(#perception-plane)" opacity="0.6" />
          <path d="M400 540 1160 460" opacity="0.2" strokeDasharray="3 10" />
        </g>

        <g clipPath="url(#perception-plane-clip)">
          <g stroke="#3d8bff" strokeWidth="0.75" opacity="0.12">
            {[0.25, 0.5, 0.75].map((t) => (
              <g key={t}>
                <path d={`M${880 + 600 * t} ${140 + 100 * t} ${840 + 600 * t} ${660 + 140 * t}`} />
                <path d={`M${880 - 40 * t} ${140 + 520 * t} ${1480 - 40 * t} ${240 + 560 * t}`} />
              </g>
            ))}
          </g>
          <path
            d="M820 0 1530 120"
            stroke="#3d8bff"
            strokeWidth="1.5"
            className="perception-scan"
          />
        </g>

        {features.map(({ x, y, tracked }, index) => (
          <g key={index} transform={`translate(${x} ${y})`}>
            <circle r={tracked ? 2.5 : 1.5} fill={tracked ? "#3d8bff" : "#8b9096"} opacity={tracked ? 0.9 : 0.5} />
            {tracked && (
              <path
                d="M-6-12H-12V-6M6-12H12V-6M12 6V12H6M-6 12H-12V6"
                stroke="#3d8bff"
                strokeWidth="1"
                opacity="0.65"
              />
            )}
          </g>
        ))}

        <g stroke="#3d8bff" strokeWidth="1" opacity="0.65">
          <circle cx="400" cy="540" r="7" />
          <path d="M385 540H415M400 525V555M880 164V140L904 144M1456 236L1480 240L1478 264M1442 776L1440 800L1416 794M864 666L840 660L842 636" />
        </g>
      </svg>
    </div>
  );
}
