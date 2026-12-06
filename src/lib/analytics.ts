import posthog from "posthog-js";

// Convert fixed portfolio content labels into readable Clarity event keys.
export function analyticsKey(label: string) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

export function trackInteraction(name: string) {
  posthog.capture("portfolio_interaction", { interaction: name });
  document.dispatchEvent(new CustomEvent("portfolio-analytics-action", { detail: name }));
}
