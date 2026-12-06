import { DecryptText } from "./decrypt-text";

interface SectionLabelProps {
  id?: string;
  label: string;
}

export function SectionLabel({ id, label }: SectionLabelProps) {
  return (
    <h2 id={id} className="section-label">
      [ <DecryptText text={label.toUpperCase()} id={`section-label-${label}`} /> ]
    </h2>
  );
}
