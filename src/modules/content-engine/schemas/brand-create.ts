import { z } from "zod";
import { BrandCreateInputSchema, type BrandCreateInput } from "@/modules/content-engine/schemas/brand";
import { BrandIntakeV1Schema } from "@/modules/content-engine/schemas/brand-intake";

export const SocialLinkInputSchema = z.object({
  label: z.string().min(1).max(80).optional(),
  url: z.string().url(),
});

export type SocialLinkInput = z.infer<typeof SocialLinkInputSchema>;

export const BrandCreateV1Schema = BrandCreateInputSchema.extend({
  intake: BrandIntakeV1Schema,
  website: z.string().url(),
  social_links: z.array(SocialLinkInputSchema).max(10).optional(),
});

export type BrandCreateV1Input = z.infer<typeof BrandCreateV1Schema>;

export type BrandCreateV1DbInput = Omit<BrandCreateV1Input, "website" | "social_links" | "intake"> & {
  intake_json: BrandCreateV1Input["intake"];
  sources: {
    website: string;
    socials: SocialLinkInput[];
  };
};

