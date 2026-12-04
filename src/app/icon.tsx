import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0A0B0C",
        }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="8" stroke="#FF6A1A" strokeWidth="1.6" />
          <path d="M12 1v6M12 17v6M1 12h6M17 12h6" stroke="#FF6A1A" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="1.6" fill="#FF6A1A" />
        </svg>
      </div>
    ),
    size
  );
}
