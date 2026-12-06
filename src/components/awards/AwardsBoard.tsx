"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { AwardItem } from "@/content/site";
import { analyticsKey, trackInteraction } from "@/lib/analytics";
import { watchMediaQuery, watchViewport } from "@/lib/animation-lifecycle";
import { DecryptText } from "@/components/ui/decrypt-text";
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

function CoverFace({ event, id }: { event: string; id: string }) {
  return (
    <div className={styles.cover}>
      <span className={styles.coverAccent} aria-hidden="true" />
      <DecryptText as="span" className={styles.coverTitle} text={event} id={id} />
    </div>
  );
}

function FrontFace({ award, flipped }: { award: AwardItem; flipped: boolean }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(award.image) && !imageFailed;
  return (
    <div className={`${styles.face} ${styles.front}`} aria-hidden={flipped}>
      <div className={styles.imageWrap} data-fit={award.imageFit ?? "cover"}>
        {showImage ? (
          <Image
            src={award.image!}
            alt=""
            fill
            sizes="(min-width: 1024px) 248px, 80vw"
            className={award.imageFit === "contain" ? styles.contain : undefined}
            style={award.imagePosition ? { objectPosition: award.imagePosition } : undefined}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <CoverFace event={award.event} id={`award-cover-title-${award.id}`} />
        )}
        <span className={styles.tag} data-place={award.place}>{award.place}</span>
      </div>
      <div className={styles.body}>
        {showImage && <DecryptText as="h3" className={styles.event} text={award.event} id={`award-title-front-${award.id}`} />}
        <p className={styles.summary}>{award.summary}</p>
        {award.project && (
          <DecryptText as="span" className={styles.project} text={award.project.toUpperCase()} id={`award-project-front-${award.id}`} />
        )}
      </div>
    </div>
  );
}

function BackFace({ award, flipped }: { award: AwardItem; flipped: boolean }) {
  return (
    <div className={`${styles.face} ${styles.back}`} aria-hidden={!flipped}>
      <div className={styles.backHeader}>
        <span>{award.place}</span>
        <DecryptText as="span" className={styles.backEvent} text={award.event} id={`award-title-back-${award.id}`} />
      </div>
      <p className={styles.detail}>{award.detail}</p>
      {award.project && (
        <DecryptText as="span" className={styles.project} text={award.project.toUpperCase()} id={`award-project-back-${award.id}`} />
      )}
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

  function toggleAward(id: string) {
    trackInteraction(`award_${id}_flip`);
    setFlippedId((prev) => (prev === id ? null : id));
  }

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    return watchMediaQuery(mq, sync);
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
    let boardVisible = false;
    let raf = 0;
    let elapsed = 0;
    let previous: number | undefined;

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

    const canAnimate = () => boardVisible && !document.hidden && !reduce.matches;

    function resetPlacement() {
      cards.forEach((card, i) => {
        motion[i] = createMotion();
        card.style.removeProperty("transform");
        card.style.removeProperty("z-index");
        delete card.dataset.hovered;
      });
    }

    function sync() {
      if (canAnimate()) {
        if (!raf) raf = requestAnimationFrame(frame);
        return;
      }
      cancelAnimationFrame(raf);
      raf = 0;
      previous = undefined;
      if (reduce.matches) resetPlacement();
    }

    function frame(t: number) {
      raf = 0;
      if (!canAnimate()) return;
      if (previous !== undefined) elapsed += Math.min(t - previous, 50);
      previous = t;
      for (let i = 0; i < cards.length; i++) {
        const m = motion[i];
        m.liftAmt += ((m.hovered ? 1 : 0) - m.liftAmt) * 0.2;
        m.bobY = Math.sin(elapsed / 1400 + i * 1.3) * BOB_AMPLITUDE;
        const depth = HOME[i].z / 50;
        m.parallaxX = pointerNX * 9 * depth;
        m.parallaxY = pointerNY * 7 * depth;
        if (!m.hovered) {
          m.tiltX += (0 - m.tiltX) * 0.25;
          m.tiltY += (0 - m.tiltY) * 0.25;
        }
        apply(i);
      }
      raf = requestAnimationFrame(frame);
    }

    function onBoardPointerMove(e: PointerEvent) {
      if (!canAnimate()) return;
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
      function onPointerMove(e: PointerEvent) {
        const m = motion[i];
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
        if (!canAnimate()) return;
        motion[i].hovered = true;
        card.dataset.hovered = "true";
      }
      function onPointerLeave() {
        motion[i].hovered = false;
        card.dataset.hovered = "false";
      }

      card.addEventListener("pointermove", onPointerMove);
      card.addEventListener("pointerenter", onPointerEnter);
      card.addEventListener("pointerleave", onPointerLeave);
      cleanups.push(() => {
        card.removeEventListener("pointermove", onPointerMove);
        card.removeEventListener("pointerenter", onPointerEnter);
        card.removeEventListener("pointerleave", onPointerLeave);
      });
    });

    board.addEventListener("pointermove", onBoardPointerMove);
    board.addEventListener("pointerleave", onBoardPointerLeave);

    const unwatchViewport = watchViewport(board, (inView) => {
      boardVisible = inView;
      sync();
    });
    const unwatchReduce = watchMediaQuery(reduce, sync);
    document.addEventListener("visibilitychange", sync);

    return () => {
      cancelAnimationFrame(raf);
      unwatchViewport();
      unwatchReduce();
      document.removeEventListener("visibilitychange", sync);
      resetPlacement();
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
            style={{
              "--x": `${HOME[i].x}%`, "--y": `${HOME[i].y}%`, "--w": `${widthFor(i)}px`,
              "--angle": `${HOME[i].rot}deg`, "--z": HOME[i].z,
            } as React.CSSProperties}
          >
            <div
              ref={(el) => { cardRefs.current[i] = el; }}
              data-award-id={award.id}
              data-flipped={flippedId === award.id}
              className={`corner-frame ${styles.card}`}
              onClick={(event) => {
                if (event.target instanceof Element && !event.target.closest("a")) toggleAward(award.id);
              }}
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
                onClick={() => toggleAward(award.id)}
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
