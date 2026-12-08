import { route } from "@/lib/http";
import { requireUser } from "@/lib/session";

export const GET = route(async () => Response.json({ user: await requireUser() }));
