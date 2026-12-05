interface SectionLabelProps {
  index: string;
  label: string;
}

export function SectionLabel({ index, label }: SectionLabelProps) {
  return (
    <h2 className="section-label">
      [ {index} / {label.toUpperCase()} ]
    </h2>
  );
}
