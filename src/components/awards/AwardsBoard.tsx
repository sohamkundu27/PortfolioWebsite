"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { AwardItem } from "@/content/site";
import { analyticsKey, trackInteraction } from "@/lib/analytics";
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

type Motion = {
  parallaxX: number; parallaxY: number;
  tiltX: number; tiltY: number;
  liftAmt: number;
  bobY: number;
  hovered: boolean;
};

function createMotion(): Motion {
  return {
    parallaxX: 0, parallaxY: 0,
    tiltX: 0, tiltY: 0,
    liftAmt: 0,
    bobY: 0,
    hovered: false,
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
          <Image
            src={award.image}
            alt=""
            fill
            sizes="320px"
            className={award.imageFit === "contain" ? styles.contain : undefined}
            style={award.imagePosition ? { objectPosition: award.imagePosition } : undefined}
          />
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
      {award.links?.length ? (
        <div className={styles.links}>
          {award.links.map((link) => (
            <LinkButton
              key={link.href}
              href={link.href}
              label={link.label}
              analyticsEvent={`award_${award.id}_link_${analyticsKey(link.label)}`}
              tabIndex={flipped ? undefined : -1}
            />
          ))}
        </div>
      ) : null}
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

    function boardRect() {
      return board!.getBoundingClientRect();
    }

    function apply(i: number) {
      const el = cards[i];
      const m = motion[i];
      const home = HOME[i];
      const rot = home.rot * (1 - m.liftAmt);
      const dx = m.parallaxX;
      const dy = m.parallaxY + m.bobY;
      el.style.transform = `translate(-50%, -50%) translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${rot.toFixed(2)}deg) rotateX(${m.tiltX.toFixed(2)}deg) rotateY(${m.tiltY.toFixed(2)}deg)`;
      el.style.zIndex = String(m.hovered ? 100 : home.z);
      el.dataset.hovered = String(m.hovered);
    }

    function frame(t: number) {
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

      function onPointerMove(e: PointerEvent) {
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
        const id = card.dataset.awardId!;
        trackInteraction(`award_${id}_flip`);
        setFlippedId((prev) => (prev === id ? null : id));
      }

      card.addEventListener("pointermove", onPointerMove);
      card.addEventListener("pointerenter", onPointerEnter);
      card.addEventListener("pointerleave", onPointerLeave);
      card.addEventListener("click", onClick);
      cleanups.push(() => {
        card.removeEventListener("pointermove", onPointerMove);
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
