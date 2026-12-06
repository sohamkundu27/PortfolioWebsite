interface SectionLabelProps {
  id?: string;
  label: string;
}

export function SectionLabel({ id, label }: SectionLabelProps) {
  return (
    <h2 id={id} className="section-label">
      [ {label.toUpperCase()} ]
    </h2>
  );
}
