interface SectionLabelProps {
  id?: string;
  index: string;
  label: string;
}

export function SectionLabel({ id, index, label }: SectionLabelProps) {
  return (
    <h2 id={id} className="section-label">
      [ {index} / {label.toUpperCase()} ]
    </h2>
  );
}
