import Image from "next/image";
import { OrthographicCamera } from "three/src/cameras/OrthographicCamera.js";
import { person, socialLinks, heroLabel } from "@/content/site";
import { DroneMapping } from "@/components/hero/DroneMapping";
import styles from "@/components/hero/robotics-hero.module.css";
import { LiveClock } from "@/components/ui/live-clock";
import { LinkButton } from "@/components/ui/link-button";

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
  return (
    <section id="top" className={styles.hero}>
      <DroneMapping cameraMatrix={cityCameraMatrix()} />

      <div className={styles.shell}>
        <div className={styles.location} data-hero-foreground="clock">
          <LiveClock />
          <span aria-hidden="true">·</span>
          <span className="text-accent-text">{person.location}</span>
        </div>
        <div className={styles.identity} data-hero-foreground="intro">
          <p className={styles.eyebrow}>{heroLabel}</p>
          <h1>{person.name}</h1>
          <p className={styles.profile}>{person.affiliation} · {person.gradDate}</p>

          <div className={styles.links}>
            {socialLinks.map((link) => <LinkButton key={link.href} href={link.href} label={link.label} />)}
          </div>
        </div>

        <div className={`${styles.portrait} corner-frame is-active`} data-hero-foreground="headshot">
          <div className={styles.photo}>
            <Image src={person.headshot} alt="Soham Kundu" fill sizes="(max-width: 440px) 85vw, 340px" priority />
          </div>
          <span className="corner-bl" aria-hidden="true" />
          <span className="corner-br" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
