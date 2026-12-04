import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0A0B0C",
          padding: "64px 72px",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "linear-gradient(to right, #1F2327 1px, transparent 1px), linear-gradient(to bottom, #1F2327 1px, transparent 1px)",
            backgroundSize: "40px 40px",
            opacity: 0.5,
            display: "flex",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 16, zIndex: 1 }}>
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="8" stroke="#006EFE" strokeWidth="1.6" />
            <path d="M12 1v6M12 17v6M1 12h6M17 12h6" stroke="#006EFE" strokeWidth="1.6" />
            <circle cx="12" cy="12" r="1.6" fill="#006EFE" />
          </svg>
          <span style={{ color: "#8B9096", fontSize: 22, letterSpacing: 4 }}>[ SOKU ]</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", zIndex: 1 }}>
          <span style={{ color: "#006EFE", fontSize: 24, letterSpacing: 3, marginBottom: 18 }}>
            [ PERCEPTION &amp; AUTONOMY ]
          </span>
          <span style={{ color: "#E8E6E1", fontSize: 96, fontWeight: 700, lineHeight: 1, textTransform: "uppercase" }}>
            Soham Kundu
          </span>
          <span style={{ color: "#8B9096", fontSize: 28, marginTop: 20 }}>
            Perception &amp; autonomy for things that move.
          </span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", color: "#8B9096", fontSize: 20, zIndex: 1 }}>
          <span>CE + CS @ UW–MADISON · MAY 2028</span>
          <span>SOHAMKUNDU.DEV</span>
        </div>
      </div>
    ),
    size
  );
}
