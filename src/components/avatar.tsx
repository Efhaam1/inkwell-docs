import type { PublicUser } from "@/lib/types";

function isLight(hex: string) {
  const n = parseInt(hex.replace("#", "").padEnd(6, "0"), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");

export function Avatar({ user, size = 28, ring }: { user: Pick<PublicUser, "name" | "color">; size?: number; ring?: boolean }) {
  return (
    <span
      title={user.name}
      aria-label={user.name}
      role="img"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none ${ring ? "ring-2 ring-surface" : ""}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.4),
        background: user.color,
        color: isLight(user.color) ? "#2a2108" : "#fff",
      }}
    >
      {initials(user.name)}
    </span>
  );
}

export function Logo({ size = 22 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 font-serif text-[19px] font-semibold tracking-tight text-ink">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect width="24" height="24" rx="6" fill="var(--color-accent)" />
        <path d="M8 17c3-.5 5.5-3 7.5-9-2.3 1.2-4.700 3.300-6.500 6.500M8 17l2-3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Inkwell
    </span>
  );
}
