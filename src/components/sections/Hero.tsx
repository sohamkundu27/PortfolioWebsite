import Image from "next/image";
import { person, socialLinks, heroLabel } from "@/content/site";
import { RoboticsViewport } from "@/components/hero/RoboticsViewport";
import styles from "@/components/hero/robotics-hero.module.css";
import { LiveClock } from "@/components/ui/live-clock";
import { LinkButton } from "@/components/ui/link-button";

export function Hero() {
  return (
    <section id="top" className={styles.hero}>
      <div className={styles.shell}>
        <div className={styles.location}>
          <LiveClock />
          <span aria-hidden="true">·</span>
          <span className="text-accent-text">{person.location}</span>
        </div>
        <div className={styles.identity}>
          <p className={styles.eyebrow}>{heroLabel}</p>
          <h1>{person.name}</h1>
          <p className={styles.profile}>{person.affiliation} · {person.gradDate}</p>

          <div className={styles.links}>
            {socialLinks.map((link) => <LinkButton key={link.href} href={link.href} label={link.label} />)}
          </div>
        </div>

        <div className={`${styles.portrait} corner-frame is-active`}>
          <div className={styles.photo}>
            <Image src={person.headshot} alt="Soham Kundu" fill sizes="(max-width: 440px) 85vw, 340px" priority />
          </div>
          <span className="corner-bl" aria-hidden="true" />
          <span className="corner-br" aria-hidden="true" />
        </div>

        <RoboticsViewport />
      </div>
    </section>
  );
}
