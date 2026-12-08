import { z } from "zod";
import { CONTENT_MAX_BYTES, TITLE_MAX } from "./types";

const title = z.string().trim().min(1, "Title is required").max(TITLE_MAX, `Title must be at most ${TITLE_MAX} characters`);
const content = z
  .string()
  .refine((value) => Buffer.byteLength(value) <= CONTENT_MAX_BYTES, "Document is too large (1MB maximum)");
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

export const createDocumentSchema = z.object({
  title: title.optional(),
  content: content.optional(),
});

export const updateDocumentSchema = z.object({
  title: title.optional(),
  content: content.optional(),
  baseUpdatedAt: z.string().optional(),
});

export const shareSchema = z.object({
  email,
  role: z.enum(["viewer", "editor"]),
});

export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;
