import Image from "next/image";
import { person, socialLinks, heroLabel, heroTagline } from "@/content/site";
import { RoboticsViewport } from "@/components/hero/RoboticsViewport";
import styles from "@/components/hero/robotics-hero.module.css";
import { LiveClock } from "@/components/ui/live-clock";
import { LinkButton } from "@/components/ui/link-button";

export function Hero() {
  const [firstName, lastName] = person.name.split(" ");
  return (
    <section id="top" className={styles.hero}>
      <div className={styles.shell}>
        <div className={styles.identity}>
          <p className={styles.eyebrow}>{heroLabel}</p>
          <h1><span>{firstName}</span>{" "}<span>{lastName}</span></h1>
          <p className={styles.tagline}>{heroTagline}</p>

          <div className={styles.profile}>
            <div className={styles.portrait}>
              <Image src={person.headshot} alt="Soham Kundu" fill sizes="54px" />
            </div>
            <div>
              <p>{person.affiliation} · {person.gradDate}</p>
              <div className={styles.location}>
                <LiveClock />
                <span>{person.location}</span>
              </div>
            </div>
          </div>

          <div className={styles.links}>
            {socialLinks.map((link) => <LinkButton key={link.href} href={link.href} label={link.label} />)}
          </div>
        </div>

        <RoboticsViewport />
      </div>
    </section>
  );
}
