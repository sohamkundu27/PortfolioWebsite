import { memo } from "react";
import Image from "next/image";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { analyticsClick, contentProperties } from "@/lib/analytics";
import { DecryptText } from "@/components/ui/decrypt-text";
import { LinkButton } from "@/components/ui/link-button";
import { roleDates } from "./model";
import type { ReplayRole } from "./model";
import styles from "./replay.module.css";

export function RoleLogo({ role }: { role: ReplayRole }) {
  return (
    <span className={`${styles.logo} ${role.logoTreatment === "card" ? styles.logoCard : ""}`}>
      <Image src={role.logo} alt="" fill sizes="32px" loading="eager" className={role.logoTreatment === "card" ? "object-contain" : "object-cover"} />
    </span>
  );
}

export function PanelHeader({ title, titleId, children, live = false }: {
  title: string;
  titleId?: string;
  children?: React.ReactNode;
  live?: boolean;
}) {
  return (
    <div className={styles.panelHeader}>
      <h4>{live && <span className={styles.liveDot} aria-hidden="true" />}<DecryptText text={title} id={titleId ?? `panel-${title}`} /></h4>
      {children}
    </div>
  );
}

function InspectorNav({ roles, active, onSelect, layout }: {
  layout: "desktop" | "mobile";
  roles: ReplayRole[];
  active: ReplayRole | undefined;
  onSelect: (role: ReplayRole) => void;
}) {
  const index = active ? roles.findIndex((role) => role.id === active.id) : -1;
  const prevRole = index > 0 ? roles[index - 1] : undefined;
  const nextRole = index >= 0 && index < roles.length - 1 ? roles[index + 1] : undefined;
  return (
    <div className={styles.inspectorNav}>
      <button
        type="button"
        className="focus-ring"
        aria-label="Previous role"
        data-analytics-click={prevRole && analyticsClick(`experience.inspector.${layout}.previous`, "Previous inspector role", "button", "experience", "previous",
          contentProperties("experience", prevRole.id, prevRole.company))}
        disabled={!prevRole}
        onClick={() => prevRole && onSelect(prevRole)}
      >
        <ChevronLeft size={14} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="focus-ring"
        aria-label="Next role"
        data-analytics-click={nextRole && analyticsClick(`experience.inspector.${layout}.next`, "Next inspector role", "button", "experience", "next",
          contentProperties("experience", nextRole.id, nextRole.company))}
        disabled={!nextRole}
        onClick={() => nextRole && onSelect(nextRole)}
      >
        <ChevronRight size={14} aria-hidden="true" />
      </button>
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
  return (
    <dl className={styles.message}>
      <dl className={styles.messageHeader}>
        <Field name="stamp"><span aria-label={roleDates(role).replace(" → ", " to ")}>{roleDates(role)}</span></Field>
      </dl>
      <Field name="org">
        <span className={styles.string}>
          &quot;<DecryptText text={role.company} id={`inspector-company-${role.id}`} />&quot;
        </span>
      </Field>
      <Field name="role">
        <span className={styles.string}>
          &quot;<DecryptText text={role.position} id={`inspector-position-${role.id}`} />&quot;
        </span>
      </Field>
      <Field name="summary">{role.description}</Field>
      <Field name="location"><Quoted>{role.location}</Quoted></Field>
      {role.links?.length ? (
        <div className={styles.linksField}>
          <dt>links:</dt>
          <dd>
            <ul className={styles.messageLinks}>
              {role.links.map((link) => (
                <li key={link.href}><LinkButton href={link.href} label={link.label} analyticsClick={analyticsClick(`experience.${role.id}.${link.id}`, `${role.company} · ${link.label}`, "link", "experience", "open_link",
                  contentProperties("experience", role.id, role.company))} /></li>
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
          <div className={styles.inspectorReadout}>
            <span>{active ? `MSG ${String(active.ordinal + 1).padStart(2, "0")} / ${String(roles.length).padStart(2, "0")}` : "NO MSG"}</span>
            <InspectorNav roles={roles} active={active} onSelect={onSelect} layout="desktop" />
          </div>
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
                data-analytics-click={analyticsClick(`experience.mobile.${role.id}`, role.company, "card", "experience", selected ? "select" : "expand", {
                  ...contentProperties("experience", role.id, role.company),
                  ...(!selected && active ? { collapsed_experience_id: active.id } : {}),
                })}
                onClick={() => onSelect(role)}
              >
                <RoleLogo role={role} />
                <span className={styles.mobileRoleText}>
                  <span className={styles.mobileDates}>{roleDates(role)}{role.scheduled && <span> · SCHEDULED</span>}</span>
                  <strong><DecryptText text={role.company} id={`inspector-mobile-company-${role.id}`} /></strong>
                  <DecryptText as="span" text={role.position} id={`inspector-mobile-position-${role.id}`} />
                </span>
                <ChevronDown size={15} aria-hidden="true" className={styles.chevron} />
              </button>
              <div id={`replay-message-${role.id}`} hidden={!selected} className={styles.messagePane} data-role={role.id} data-analytics-experience={JSON.stringify(contentProperties("experience", role.id, role.company))}>
                <div className={styles.mobileInspectorHeading}>
                  <PanelHeader title="/inspector" titleId={`panel-inspector-mobile-${role.id}`}>
                    <InspectorNav roles={roles} active={active} onSelect={onSelect} layout="mobile" />
                  </PanelHeader>
                </div>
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
