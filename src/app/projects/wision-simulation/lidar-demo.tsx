"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { watchMediaQuery } from "@/lib/animation-lifecycle";

const poster = "/videos/wision-simulation/poster.jpg";
const label = "Simulated LiDAR scan sweeping a night street, rendered in Mitsuba 3";

export function LidarDemo() {
  const [allowMotion, setAllowMotion] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const sync = () => {
      setAllowMotion(query.matches);
      if (!query.matches) setPlaying(false);
    };
    sync();
    return watchMediaQuery(query, sync);
  }, []);

  return (
    <div className="relative aspect-video w-full" onContextMenu={(event) => event.preventDefault()}>
      <Image src={poster} alt={allowMotion ? "" : label} width={1280} height={720} priority unoptimized className="h-auto w-full" />
      {allowMotion && (
        <video
          src="/videos/wision-simulation/lidar_demo.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster={poster}
          disablePictureInPicture
          controlsList="nodownload noremoteplayback"
          aria-label={label}
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className={`pointer-events-none absolute inset-0 h-full w-full object-contain ${playing ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </div>
  );
}
