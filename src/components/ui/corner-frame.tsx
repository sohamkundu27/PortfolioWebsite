import { ReactNode } from "react";

interface CornerFrameProps {
  children: ReactNode;
  className?: string;
  active?: boolean;
  "data-analytics-project"?: string;
  as?: "div" | "article" | "li";
}

export function CornerFrame({ children, className = "", active = false, as = "div", "data-analytics-project": analyticsProject }: CornerFrameProps) {
  const Comp = as;
  return (
    <Comp data-analytics-project={analyticsProject} className={`corner-frame ${active ? "is-active" : ""} ${className}`}>
      {children}
      <span className="corner-bl" aria-hidden="true" />
      <span className="corner-br" aria-hidden="true" />
    </Comp>
  );
}
