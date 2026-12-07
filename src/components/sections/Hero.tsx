import { analyticsClick } from "@/lib/analytics";
import Image from "next/image";
import { OrthographicCamera } from "three/src/cameras/OrthographicCamera.js";
import { person, socialLinks, heroLabel } from "@/content/site";
import { DroneMapping } from "@/components/hero/DroneMapping";
import styles from "@/components/hero/robotics-hero.module.css";
import { LiveClock } from "@/components/ui/live-clock";
import { LinkButton } from "@/components/ui/link-button";
import { DecryptText } from "@/components/ui/decrypt-text";

function cityCameraMatrix() {
  // The view never rotates. Project it once on the server so the browser
  // gets a fixed camera matrix without the Three.js camera and scene classes.
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.set(14.5, 10, 14.5);
  camera.lookAt(4.5, 0, 4.5);
  camera.updateMatrixWorld();
  return camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).toArray();
}

export function Hero() {
  const profileDetails = `@ ${person.university} · ${person.gradDate}`;

  return (
    <section id="top" tabIndex={-1} className={`${styles.hero} outline-none`}>
      <DroneMapping cameraMatrix={cityCameraMatrix()} />

      <div className={styles.shell}>
        <div className={styles.location}>
          <LiveClock />
          <span aria-hidden="true">·</span>
          <span className="text-accent-text">{person.location}</span>
        </div>
        <div className={styles.identity}>
          <DecryptText as="p" text={heroLabel} id="hero-eyebrow" trigger="immediate" className={styles.eyebrow} />
          <DecryptText as="h1" text={person.name} id="hero-name" trigger="immediate" />
          <DecryptText
            as="p"
            text={`${person.degrees} ${profileDetails}`}
            id="hero-profile"
            trigger="immediate"
            className={`${styles.profile} ${styles.profileDesktop}`}
          />
          <DecryptText
            as="p"
            text={`${person.shortDegrees} ${profileDetails}`}
            id="hero-profile-mobile"
            trigger="immediate"
            className={`${styles.profile} ${styles.profileMobile}`}
          />

          <div className={styles.links}>
            {socialLinks.map((link) => {
              const copy = link.id === "email";
              return (
                <LinkButton key={link.id} href={link.href} label={link.label} analyticsClick={analyticsClick(
                  `hero.${copy ? "copy-email" : link.id}`, copy ? "Copy email" : link.label,
                  copy ? "button" : "link", "hero", copy ? "copy_email" : "open_link",
                )} />
              );
            })}
          </div>
        </div>

        <div className={`${styles.portrait} corner-frame is-active`}>
          <div className={styles.photo}>
            <Image src={person.headshot} alt="Soham Kundu" fill sizes="(max-width: 300px) 150px, (max-width: 400px) 50vw, (max-width: 767px) 200px, 400px" priority />
          </div>
          <span className="corner-bl" aria-hidden="true" />
          <span className="corner-br" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
