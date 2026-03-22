import type { BrandCreateV1Input } from "@/modules/content-engine/schemas/brand-create";
import { BrandCreateV1Schema, type SocialLinkInput } from "@/modules/content-engine/schemas/brand-create";
import { createBrandAndReturnId, insertBrandSources } from "@/modules/content-engine/data/repositories/brands";
import { uploadBrandDocuments } from "@/modules/content-engine/data/repositories/brandDocuments";

export async function createBrandWithSourcesAndDocumentsV1(args: {
  workspaceId: string;
  input: BrandCreateV1Input;
  files: Array<{
    name: string;
    type: string | null;
    size: number;
    arrayBuffer: () => Promise<ArrayBuffer>;
  }>;
}): Promise<{ brandId: string }> {
  const validated = BrandCreateV1Schema.parse(args.input);
  const socials: SocialLinkInput[] = validated.social_links ?? [];
  const brandId = await createBrandAndReturnId({
    workspaceId: args.workspaceId,
    input: {
      name: validated.name,
      industry: validated.industry,
      country: validated.country,
      timezone: validated.timezone,
      primary_language: validated.primary_language,
      intake_json: validated.intake,
      sources: {
        website: validated.website,
        socials,
      },
    },
  });
  if (!brandId) throw new Error("Brand creation failed");

  await insertBrandSources({
    brandId,
    website: validated.website,
    socials,
  });

  if (args.files.length) {
    await uploadBrandDocuments({ brandId, files: args.files });
  }

  return { brandId };
}

