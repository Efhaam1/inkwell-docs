import { deleteDocument, getDocument, updateDocument } from "@/lib/documents";
import { getDb } from "@/lib/db";
import { noContent, parseJson, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { updateDocumentSchema } from "@/lib/validation";

type Params = { id: string };

export const GET = route<Params>(async (_request, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  return Response.json(await getDocument(await getDb(), user.id, id));
});

export const PATCH = route<Params>(async (request, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const input = await parseJson(request, updateDocumentSchema);
  return Response.json(await updateDocument(await getDb(), user.id, id, input));
});

export const DELETE = route<Params>(async (_request, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  await deleteDocument(await getDb(), user.id, id);
  return noContent();
});
