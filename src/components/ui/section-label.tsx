interface SectionLabelProps {
  index: string;
  label: string;
  className?: string;
}

export function SectionLabel({ index, label, className = "" }: SectionLabelProps) {
  return (
    <h2 className={`font-mono text-xs tracking-[0.18em] text-accent-text ${className}`}>
      [ {index} / {label.toUpperCase()} ]
    </h2>
  );
}
