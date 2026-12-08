import { getDocument } from "@/lib/documents";
import { getDb } from "@/lib/db";
import { exportDocument } from "@/lib/export";
import { ValidationError } from "@/lib/errors";
import { route } from "@/lib/http";
import { requireUser } from "@/lib/session";

export const GET = route<{ id: string }>(async (request, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const format = new URL(request.url).searchParams.get("format");
  if (format !== "md" && format !== "html") throw new ValidationError("format must be md or html");

  const { body, contentType, disposition } = exportDocument(await getDocument(await getDb(), user.id, id), format);
  return new Response(body, { headers: { "Content-Type": contentType, "Content-Disposition": disposition } });
});
