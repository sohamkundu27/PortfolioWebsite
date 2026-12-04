export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 150 32"
      className={className}
      role="img"
      aria-label="SOKU"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="var(--accent)" strokeWidth="1.4" fill="none">
        <circle cx="12" cy="16" r="9" />
        <path d="M12 3v6M12 23v6M-1 16h6M19 16h6" />
      </g>
      <circle cx="12" cy="16" r="1.6" fill="var(--accent)" />
      <text
        x="30"
        y="23"
        fontFamily="var(--font-headline)"
        fontSize="22"
        fontWeight="700"
        letterSpacing="1"
        fill="var(--text)"
        style={{ textTransform: "uppercase" }}
      >
        SOKU
      </text>
    </svg>
  );
}
