import { memo } from "react";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { analyticsKey } from "@/lib/analytics";
import { LinkButton } from "@/components/ui/link-button";
import { identifier, roleDates } from "./model";
import type { ReplayRole } from "./model";
import styles from "./replay.module.css";

export function RoleLogo({ role }: { role: ReplayRole }) {
  return (
    <span className={`${styles.logo} ${role.logoTreatment === "card" ? styles.logoCard : ""}`}>
      <Image src={role.logo} alt="" fill sizes="32px" loading="eager" className={role.logoTreatment === "card" ? "object-contain" : "object-cover"} />
    </span>
  );
}

export function PanelHeader({ title, children, live = false }: {
  title: string;
  children?: React.ReactNode;
  live?: boolean;
}) {
  return (
    <div className={styles.panelHeader}>
      <h4>{live && <span className={styles.liveDot} aria-hidden="true" />}{title}</h4>
      {children}
    </div>
  );
}

function Field({ name, children }: { name: string; children: React.ReactNode }) {
  return <div className={styles.field}><dt>{name}:</dt><dd>{children}</dd></div>;
}

function Quoted({ children }: { children: string }) {
  return <span className={styles.string}>&quot;{children}&quot;</span>;
}

function Message({ role }: { role: ReplayRole }) {
  const company = role.company.replace(/\s+\(.+\)$/, "");
  return (
    <dl className={styles.message}>
      <Field name="header">
        <dl className={styles.messageHeader}>
          <Field name="stamp"><span aria-label={roleDates(role).replace(" → ", " to ")}>{roleDates(role)}</span></Field>
          <Field name="frame_id"><Quoted>{identifier(company)}</Quoted></Field>
        </dl>
      </Field>
      <Field name="org"><Quoted>{role.company}</Quoted></Field>
      <Field name="role"><Quoted>{role.position}</Quoted></Field>
      <Field name="summary">{role.description}</Field>
      <Field name="employment"><Quoted>{role.employmentType}</Quoted></Field>
      <Field name="location"><Quoted>{role.location}</Quoted></Field>
      <Field name="tags">
        <span className={styles.yamlList}>[{role.tags.map((tag, index) => (
          <span key={tag}><Quoted>{tag}</Quoted>{index < role.tags.length - 1 ? ", " : ""}</span>
        ))}]</span>
      </Field>
      {role.links?.length ? (
        <div className={styles.linksField}>
          <dt>links:</dt>
          <dd>
            <ul className={styles.messageLinks}>
              {role.links.map((link) => (
                <li key={link.href}><LinkButton href={link.href} label={link.label} analyticsEvent={`experience_${role.id}_link_${analyticsKey(link.label)}`} /></li>
              ))}
            </ul>
          </dd>
        </div>
      ) : null}
    </dl>
  );
}

export const Inspector = memo(function Inspector({ roles, active, reduceMotion, onSelect }: {
  roles: ReplayRole[];
  active: ReplayRole | undefined;
  reduceMotion: boolean;
  onSelect: (role: ReplayRole) => void;
}) {
  return (
    <div className={styles.inspector}>
      <div className={styles.inspectorHeader}>
        <PanelHeader title="/inspector">
          <span>{active ? `MSG ${String(active.ordinal + 1).padStart(2, "0")} / ${String(roles.length).padStart(2, "0")}` : "NO MSG"}</span>
        </PanelHeader>
      </div>
      <div className={styles.roleList} aria-live="polite">
        {roles.map((role) => {
          const selected = role.id === active?.id;
          return (
            <div key={role.id} className={styles.roleEntry} data-active={selected}>
              <button
                type="button"
                className={`${styles.mobileRole} focus-ring`}
                aria-expanded={selected}
                aria-controls={`replay-message-${role.id}`}
                data-analytics-click={`experience_${role.id}_mobile_card`}
                onClick={() => onSelect(role)}
              >
                <RoleLogo role={role} />
                <span className={styles.mobileRoleText}>
                  <span className={styles.mobileDates}>{roleDates(role)}{role.scheduled && <span> · SCHEDULED</span>}</span>
                  <strong>{role.company}</strong>
                  <span>{role.position}</span>
                </span>
                <ChevronDown size={15} aria-hidden="true" className={styles.chevron} />
              </button>
              <div id={`replay-message-${role.id}`} hidden={!selected} className={styles.messagePane} data-role={role.id}>
                <div className={styles.mobileInspectorHeading}><PanelHeader title="/inspector" /></div>
                <div key={selected ? "selected" : "inactive"} className={selected && !reduceMotion ? styles.decode : undefined}>
                  <Message role={role} />
                </div>
              </div>
            </div>
          );
        })}
        {!active && <p className={styles.empty}>No messages at this date.</p>}
      </div>
    </div>
  );
});
