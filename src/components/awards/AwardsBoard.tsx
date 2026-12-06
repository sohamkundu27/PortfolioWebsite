"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { AwardItem } from "@/content/site";
import { trackInteraction } from "@/lib/analytics";
import { LinkButton } from "@/components/ui/link-button";
import styles from "./awards-board.module.css";

// Resting positions are percentages of the board. The top 3 (podium finishes)
// run bigger than the second row so they fill more of the board's open space.
const CARD_WIDTH = 222;
const TOP_CARD_WIDTH = 248;
const widthFor = (i: number) => (i < 3 ? TOP_CARD_WIDTH : CARD_WIDTH);
const HOME = [
  { x: 50, y: 29, rot: -2, z: 50 },
  { x: 15, y: 26, rot: -6, z: 22 },
  { x: 85, y: 27, rot: 5, z: 25 },
  { x: 13, y: 76, rot: 4, z: 24 },
  { x: 38, y: 77, rot: -5, z: 15 },
  { x: 62, y: 76, rot: -4, z: 18 },
  { x: 87, y: 77, rot: 5, z: 16 },
] as const;

const MAX_TILT = 8;
const BOB_AMPLITUDE = 5;
const DRAG_THRESHOLD = 4;

type Motion = {
  dragX: number; dragY: number;
  velX: number; velY: number;
  parallaxX: number; parallaxY: number;
  tiltX: number; tiltY: number;
  liftAmt: number;
  bobY: number;
  hovered: boolean;
  dragging: boolean;
  dragMoved: boolean;
  pointerId: number;
  startClientX: number; startClientY: number;
  startDragX: number; startDragY: number;
  lastClientX: number; lastClientY: number; lastT: number;
};

function createMotion(): Motion {
  return {
    dragX: 0, dragY: 0,
    velX: 0, velY: 0,
    parallaxX: 0, parallaxY: 0,
    tiltX: 0, tiltY: 0,
    liftAmt: 0,
    bobY: 0,
    hovered: false,
    dragging: false,
    dragMoved: false,
    pointerId: -1,
    startClientX: 0, startClientY: 0,
    startDragX: 0, startDragY: 0,
    lastClientX: 0, lastClientY: 0, lastT: 0,
  };
}

function CoverFace({ event }: { event: string }) {
  return (
    <div className={styles.cover}>
      <span className={styles.coverAccent} aria-hidden="true" />
      <span className={styles.coverTitle}>{event}</span>
    </div>
  );
}

function FrontFace({ award, flipped }: { award: AwardItem; flipped: boolean }) {
  return (
    <div className={`${styles.face} ${styles.front}`} aria-hidden={flipped}>
      <div className={styles.imageWrap} data-fit={award.imageFit ?? "cover"}>
        {award.image ? (
          <Image src={award.image} alt="" fill sizes="320px" className={award.imageFit === "contain" ? styles.contain : undefined} />
        ) : (
          <CoverFace event={award.event} />
        )}
        <span className={styles.tag} data-place={award.place}>{award.place}</span>
      </div>
      <div className={styles.body}>
        {award.image && <h3 className={styles.event}>{award.event}</h3>}
        <p className={styles.summary}>{award.summary}</p>
        {award.project && <span className={styles.project}>{award.project.toUpperCase()}</span>}
      </div>
    </div>
  );
}

function BackFace({ award, flipped }: { award: AwardItem; flipped: boolean }) {
  return (
    <div className={`${styles.face} ${styles.back}`} aria-hidden={!flipped}>
      <div className={styles.backHeader}>
        <span>{award.place}</span>
        <span className={styles.backEvent}>{award.event}</span>
      </div>
      <p className={styles.detail}>{award.detail}</p>
      {award.project && <span className={styles.project}>{award.project.toUpperCase()}</span>}
      {award.link && (
        <div>
          <LinkButton href={award.link} label="View" analyticsEvent={`award_${award.id}_link`} tabIndex={flipped ? undefined : -1} />
        </div>
      )}
    </div>
  );
}

export function AwardsBoard({ awards }: { awards: AwardItem[] }) {
  const boardRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!isDesktop) return;
    const board = boardRef.current;
    const cards = cardRefs.current.filter((c): c is HTMLDivElement => !!c);
    if (!board || cards.length === 0) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = cards.map(() => createMotion());
    let pointerNX = 0;
    let pointerNY = 0;
    let boardVisible = true;
    let raf = 0;
    let lastFrameT = performance.now();

    function boardRect() {
      return board!.getBoundingClientRect();
    }

    function clampDrag(i: number) {
      const m = motion[i];
      const home = HOME[i];
      const rect = boardRect();
      const halfW = widthFor(i) / 2;
      const halfH = halfW * (4 / 3);
      const centerX = (home.x / 100) * rect.width;
      const centerY = (home.y / 100) * rect.height;
      const minX = -centerX + halfW;
      const maxX = rect.width - centerX - halfW;
      const minY = -centerY + halfH;
      const maxY = rect.height - centerY - halfH;
      m.dragX = Math.max(minX, Math.min(maxX, m.dragX));
      m.dragY = Math.max(minY, Math.min(maxY, m.dragY));
    }

    function apply(i: number) {
      const el = cards[i];
      const m = motion[i];
      const home = HOME[i];
      const rot = home.rot * (1 - m.liftAmt);
      const dx = m.dragX + m.parallaxX;
      const dy = m.dragY + m.parallaxY + m.bobY;
      el.style.transform = `translate(-50%, -50%) translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${rot.toFixed(2)}deg) rotateX(${m.tiltX.toFixed(2)}deg) rotateY(${m.tiltY.toFixed(2)}deg)`;
      el.style.zIndex = String(m.hovered ? 100 : home.z);
      el.dataset.hovered = String(m.hovered);
    }

    function frame(t: number) {
      const dt = Math.min(48, t - lastFrameT);
      lastFrameT = t;
      if (boardVisible) {
        for (let i = 0; i < cards.length; i++) {
          const m = motion[i];
          m.liftAmt += ((m.hovered ? 1 : 0) - m.liftAmt) * 0.2;
          if (!reduce.matches) {
            m.bobY = Math.sin(t / 1400 + i * 1.3) * BOB_AMPLITUDE;
            const depth = HOME[i].z / 50;
            m.parallaxX = pointerNX * 9 * depth;
            m.parallaxY = pointerNY * 7 * depth;
          } else {
            m.bobY = 0;
            m.parallaxX = 0;
            m.parallaxY = 0;
          }
          if (!m.hovered) {
            m.tiltX += (0 - m.tiltX) * 0.25;
            m.tiltY += (0 - m.tiltY) * 0.25;
          }
          if (!m.dragging && (Math.abs(m.velX) > 0.02 || Math.abs(m.velY) > 0.02)) {
            m.dragX += m.velX * (dt / 16.67);
            m.dragY += m.velY * (dt / 16.67);
            m.velX *= 0.91;
            m.velY *= 0.91;
            clampDrag(i);
          }
          apply(i);
        }
      }
      raf = requestAnimationFrame(frame);
    }

    function onBoardPointerMove(e: PointerEvent) {
      const rect = boardRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerNX = Math.max(-1, Math.min(1, nx));
      pointerNY = Math.max(-1, Math.min(1, ny));
    }
    function onBoardPointerLeave() {
      pointerNX = 0;
      pointerNY = 0;
    }

    const cleanups: (() => void)[] = [];

    cards.forEach((card, i) => {
      const m = motion[i];

      function onPointerDown(e: PointerEvent) {
        if (e.button !== 0 || (e.target as Element).closest("a")) return;
        m.dragging = true;
        m.dragMoved = false;
        m.pointerId = e.pointerId;
        m.velX = 0;
        m.velY = 0;
        m.startClientX = e.clientX;
        m.startClientY = e.clientY;
        m.startDragX = m.dragX;
        m.startDragY = m.dragY;
        m.lastClientX = e.clientX;
        m.lastClientY = e.clientY;
        m.lastT = performance.now();
        card.setPointerCapture(e.pointerId);
        card.dataset.dragging = "true";
      }

      function onPointerMove(e: PointerEvent) {
        if (m.dragging && m.pointerId === e.pointerId) {
          const ddx = e.clientX - m.startClientX;
          const ddy = e.clientY - m.startClientY;
          if (Math.abs(ddx) + Math.abs(ddy) > DRAG_THRESHOLD) m.dragMoved = true;
          m.dragX = m.startDragX + ddx;
          m.dragY = m.startDragY + ddy;
          clampDrag(i);
          const now = performance.now();
          const dt = Math.max(1, now - m.lastT);
          m.velX = ((e.clientX - m.lastClientX) / dt) * 16.67;
          m.velY = ((e.clientY - m.lastClientY) / dt) * 16.67;
          m.lastClientX = e.clientX;
          m.lastClientY = e.clientY;
          m.lastT = now;
          return;
        }
        if (!m.hovered) return;
        const rect = card.getBoundingClientRect();
        const relX = ((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2));
        const relY = ((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2));
        const cx = Math.max(-1, Math.min(1, relX));
        const cy = Math.max(-1, Math.min(1, relY));
        m.tiltY = cx * MAX_TILT;
        m.tiltX = -cy * MAX_TILT;
        card.style.setProperty("--glare-x", `${cx * 50 + 50}%`);
        card.style.setProperty("--glare-y", `${cy * 50 + 50}%`);
      }

      function onPointerUp(e: PointerEvent) {
        if (m.pointerId !== e.pointerId) return;
        m.dragging = false;
        card.dataset.dragging = "false";
        card.releasePointerCapture(e.pointerId);
        if (e.type === "pointerup" && m.dragMoved) trackInteraction(`award_${card.dataset.awardId}_drag`);
      }

      function onPointerEnter() {
        m.hovered = true;
        card.dataset.hovered = "true";
      }
      function onPointerLeave() {
        m.hovered = false;
        card.dataset.hovered = "false";
      }

      function onClick(e: MouseEvent) {
        if ((e.target as Element).closest("a")) return;
        if (m.dragMoved) {
          m.dragMoved = false;
          return;
        }
        const id = card.dataset.awardId!;
        trackInteraction(`award_${id}_flip`);
        setFlippedId((prev) => (prev === id ? null : id));
      }

      card.addEventListener("pointerdown", onPointerDown);
      card.addEventListener("pointermove", onPointerMove);
      card.addEventListener("pointerup", onPointerUp);
      card.addEventListener("pointercancel", onPointerUp);
      card.addEventListener("pointerenter", onPointerEnter);
      card.addEventListener("pointerleave", onPointerLeave);
      card.addEventListener("click", onClick);
      cleanups.push(() => {
        card.removeEventListener("pointerdown", onPointerDown);
        card.removeEventListener("pointermove", onPointerMove);
        card.removeEventListener("pointerup", onPointerUp);
        card.removeEventListener("pointercancel", onPointerUp);
        card.removeEventListener("pointerenter", onPointerEnter);
        card.removeEventListener("pointerleave", onPointerLeave);
        card.removeEventListener("click", onClick);
      });
    });

    board.addEventListener("pointermove", onBoardPointerMove);
    board.addEventListener("pointerleave", onBoardPointerLeave);

    const intersection = new IntersectionObserver(([entry]) => {
      boardVisible = entry.isIntersecting;
    });
    intersection.observe(board);

    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      intersection.disconnect();
      board.removeEventListener("pointermove", onBoardPointerMove);
      board.removeEventListener("pointerleave", onBoardPointerLeave);
      cleanups.forEach((fn) => fn());
    };
  }, [isDesktop]);

  return (
    <>
      <div className={styles.board} ref={boardRef}>
        {awards.map((award, i) => (
          <div
            key={award.id}
            className={styles.slot}
            style={{ "--x": `${HOME[i].x}%`, "--y": `${HOME[i].y}%`, "--w": `${widthFor(i)}px` } as React.CSSProperties}
          >
            <div
              ref={(el) => { cardRefs.current[i] = el; }}
              data-award-id={award.id}
              data-flipped={flippedId === award.id}
              className={`corner-frame ${styles.card}`}
            >
              <span className={styles.glare} aria-hidden="true" />
              <button
                type="button"
                className={styles.flipControl}
                aria-pressed={flippedId === award.id}
                aria-label={`${award.event}, ${award.place}${flippedId === award.id ? ", showing details" : ""}`}
              />
              <div className={styles.flip}>
                <FrontFace award={award} flipped={flippedId === award.id} />
                <BackFace award={award} flipped={flippedId === award.id} />
              </div>
              <span className="corner-bl" aria-hidden="true" />
              <span className="corner-br" aria-hidden="true" />
            </div>
          </div>
        ))}
      </div>
      <p className={styles.hint}>drag to move · click to flip</p>
      <p className={styles.hintMobile}>tap to flip</p>

      <div className={styles.row}>
        {awards.map((award) => (
          <div key={award.id} className={styles.rowItem}>
            <div
              data-flipped={flippedId === award.id}
              className={`corner-frame ${styles.card}`}
            >
              <button
                type="button"
                className={styles.flipControl}
                aria-pressed={flippedId === award.id}
                aria-label={`${award.event}, ${award.place}${flippedId === award.id ? ", showing details" : ""}`}
                onClick={() => {
                  trackInteraction(`award_${award.id}_flip`);
                  setFlippedId((prev) => (prev === award.id ? null : award.id));
                }}
              />
              <div className={styles.flip}>
                <FrontFace award={award} flipped={flippedId === award.id} />
                <BackFace award={award} flipped={flippedId === award.id} />
              </div>
              <span className="corner-bl" aria-hidden="true" />
              <span className="corner-br" aria-hidden="true" />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
