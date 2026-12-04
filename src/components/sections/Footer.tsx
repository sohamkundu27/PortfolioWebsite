const rawSha = process.env.VERCEL_GIT_COMMIT_SHA ?? "dev";
const shortSha = rawSha.slice(0, 7);

export function Footer() {
  return (
    <footer className="border-t border-hairline py-6">
      <div className="max-w-content mx-auto px-5 sm:px-8 flex flex-col sm:flex-row justify-between items-center gap-2 font-mono text-[11px] tracking-wide text-muted">
        <span>SYS NOMINAL · BUILD {shortSha}</span>
        <span>© 2026 Soham Kundu</span>
      </div>
    </footer>
  );
}
