interface SectionLabelProps {
  index: string;
  label: string;
  className?: string;
}

export function SectionLabel({ index, label, className = "" }: SectionLabelProps) {
  return (
    <p className={`font-mono text-xs tracking-[0.18em] text-accent ${className}`}>
      [ {index} / {label.toUpperCase()} ]
    </p>
  );
}
