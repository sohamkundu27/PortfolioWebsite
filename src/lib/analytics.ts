type Section = "navigation" | "hero" | "contact" | "footer" | "projects" | "awards" | "experience" | "mission_replay";
type ElementType = "button" | "link" | "card" | "range" | "carousel";
type Property = string | number | boolean;
type Content = "project" | "award" | "experience";

export function analyticsElement(
  element_id: string, element_name: string, element_type: ElementType, section: Section, action: string,
  details?: Record<string, Property>,
) {
  return { element_id, element_name, element_type, section, action, ...details };
}

export function contentProperties(kind: Content, id: string, name: string) {
  return { [`${kind}_id`]: id, [`${kind}_name`]: name };
}

export function trackInteraction(
  element: ReturnType<typeof analyticsElement>, interaction_kind: "click" | "shortcut" | "gesture" = "click",
) {
  document.dispatchEvent(new CustomEvent("portfolio-analytics-action", {
    detail: { ...(interaction_kind === "shortcut" ? { input_method: "keyboard" } : {}), ...element, interaction_kind },
  }));
}

export function trackReplayCompletion(speed: number) {
  document.dispatchEvent(new CustomEvent("portfolio-analytics-replay-complete", { detail: speed }));
}

export function analyticsClick(...args: Parameters<typeof analyticsElement>) {
  return JSON.stringify(analyticsElement(...args));
}
