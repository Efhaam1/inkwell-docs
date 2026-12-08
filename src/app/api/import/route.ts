import { assertCanEdit, createDocument } from "@/lib/documents";
import { getDb } from "@/lib/db";
import { ValidationError } from "@/lib/errors";
import { route } from "@/lib/http";
import { assertWithinImportLimit, importFile } from "@/lib/import";
import { requireUser } from "@/lib/session";

export const POST = route(async (request) => {
  const user = await requireUser();
  const db = await getDb();
  const documentId = new URL(request.url).searchParams.get("documentId");

  const form = await request.formData().catch(() => {
    throw new ValidationError("Expected a multipart form upload");
  });
  const file = form.get("file");
  if (!(file instanceof File)) throw new ValidationError("Choose a file to import");
  assertWithinImportLimit(file.size);

  if (documentId) await assertCanEdit(db, user.id, documentId);
  const { title, html } = await importFile(file.name, Buffer.from(await file.arrayBuffer()));

  // With a documentId the editor inserts the HTML at the cursor and saves it itself.
  if (documentId) return Response.json({ html });
  return Response.json(await createDocument(db, user.id, { title, content: html }), { status: 201 });
});
