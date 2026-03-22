import { z } from "zod";

export const BrandCreateInputSchema = z.object({
  name: z.string().min(2).max(120),
  industry: z.string().min(2).max(120).optional(),
  country: z.string().default("GB"),
  timezone: z.string().default("Europe/London"),
  primary_language: z.string().default("en-GB"),
});

export type BrandCreateInput = z.infer<typeof BrandCreateInputSchema>;

export const BrandSourceInputSchema = z.object({
  type: z.enum(["website", "social"]),
  label: z.string().min(1).max(80).optional(),
  url: z.string().url(),
});

export type BrandSourceInput = z.infer<typeof BrandSourceInputSchema>;

