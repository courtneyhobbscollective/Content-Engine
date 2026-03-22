import { getOpenAI } from "@/lib/openai/client";
import { IDEAS_GENERATE_V1_SYSTEM, IDEAS_GENERATE_V1_USER } from "@/modules/content-engine/prompts/ideas/generate_v1";
import {
  ContentIdeaBatchOutputV1Schema,
  type ContentIdeaBatchOutputV1,
} from "@/modules/content-engine/schemas/content-idea";
import { isMockAiEnabled, mockContentIdeasV1 } from "@/modules/content-engine/workflows/ai/mock";
import type { IdeasGenerationParams } from "@/modules/content-engine/schemas/ideas-generation-params";
import { formatQuotaSum } from "@/modules/content-engine/schemas/ideas-generation-params";

export async function generateIdeasV1(args: {
  brandName: string;
  planningPeriodType: "month" | "campaign";
  planningPeriodLabel: string;
  strategy: unknown;
  brandBrain: unknown;
  intakeJson: unknown;
  sources: { type: "website" | "social"; label?: string; url: string }[];
  extractedDocs: { filename?: string | null; text?: string | null }[];
  pillars: Array<{
    id?: string | null;
    title: string;
    platform: "linkedin" | "instagram" | "twitter" | "substack" | "all";
    funnel_stage: "awareness" | "consideration" | "conversion" | "retention";
  }>;
  generation: IdeasGenerationParams;
}): Promise<ContentIdeaBatchOutputV1> {
  if (isMockAiEnabled()) {
    return mockContentIdeasV1({
      brandName: args.brandName,
      brandBrain: args.brandBrain,
      strategy: args.strategy,
      planningPeriodType: args.planningPeriodType,
      planningPeriodLabel: args.planningPeriodLabel,
      pillars: args.pillars,
      generation: args.generation,
    });
  }

  const openai = getOpenAI();

  const response = await openai.chat.completions.create({
    model: "gpt-4.1-mini",
    messages: [
      { role: "system", content: IDEAS_GENERATE_V1_SYSTEM },
      {
        role: "user",
        content: IDEAS_GENERATE_V1_USER({
          ...args,
          totalIdeasTarget: args.generation.totalIdeas,
          formatQuotas: args.generation.formatQuotas,
          formatQuotaSum: formatQuotaSum(args.generation.formatQuotas),
        }),
      },
    ],
    response_format: { type: "json_object" },
    temperature: 0.5,
  });

  const raw = response.choices[0]?.message?.content;
  if (!raw) throw new Error("Empty AI response");

  const parsed = JSON.parse(raw);
  const validated = ContentIdeaBatchOutputV1Schema.parse(parsed);
  return validated;
}

