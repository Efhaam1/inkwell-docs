import { verifyPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { UnauthorizedError } from "@/lib/errors";
import { parseJson, route } from "@/lib/http";
import { startSession } from "@/lib/session";
import { findCredentials } from "@/lib/users";
import { loginSchema } from "@/lib/validation";

export const POST = route(async (request) => {
  const { email, password } = await parseJson(request, loginSchema);
  const credentials = await findCredentials(await getDb(), email);
  if (!credentials || !(await verifyPassword(password, credentials.passwordHash))) {
    throw new UnauthorizedError("Invalid email or password");
  }
  await startSession(credentials.user.id);
  return Response.json({ user: credentials.user });
});
