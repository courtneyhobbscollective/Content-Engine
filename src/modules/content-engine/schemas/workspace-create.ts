import { z } from "zod";

export const WorkspaceCreateV1Schema = z.object({
  name: z.string().min(2).max(120),
});

export type WorkspaceCreateV1Input = z.infer<typeof WorkspaceCreateV1Schema>;

