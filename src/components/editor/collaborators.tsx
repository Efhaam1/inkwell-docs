import type { PublicUser, ShareEntry } from "@/lib/types";
import { Avatar } from "../avatar";

export function Collaborators({ owner, shares }: { owner: PublicUser; shares: ShareEntry[] }) {
  const people = [owner, ...shares.map((s) => s.user)];
  const shown = people.slice(0, 4);
  const extra = people.length - shown.length;
  if (people.length < 2) return null;
  return (
    <div className="flex items-center -space-x-1.5 max-sm:hidden" role="group" aria-label={`${people.length} people have access`}>
      {shown.map((u) => <Avatar key={u.id} user={u} size={26} ring />)}
      {extra > 0 && (
        <span className="inline-flex size-[26px] items-center justify-center rounded-full bg-sunken text-[10px] font-semibold text-muted ring-2 ring-surface">+{extra}</span>
      )}
    </div>
  );
}
