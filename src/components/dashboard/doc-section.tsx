export function DocSection({ title, count, empty, children }: { title: string; count: number; empty: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`sec-${title}`}>
      <h2 id={`sec-${title}`} className="mb-3 flex items-center gap-2 text-[13px] font-semibold tracking-wide text-muted uppercase">
        {title}
        <span className="rounded-full bg-sunken px-1.5 text-[11px] font-medium normal-case tabular-nums">{count}</span>
      </h2>
      {count === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-muted">{empty}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-2">{children}</ul>
      )}
    </section>
  );
}
