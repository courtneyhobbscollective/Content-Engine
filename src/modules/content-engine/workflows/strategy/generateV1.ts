import { StrategyV1Schema, type StrategyV1 } from "@/modules/content-engine/schemas/strategy";
import {
  STRATEGY_GENERATE_V1_SYSTEM,
  STRATEGY_GENERATE_V1_USER,
} from "@/modules/content-engine/prompts/strategy/generate_v1";
import { getOpenAI } from "@/lib/openai/client";
import { isMockAiEnabled, mockStrategyV1 } from "@/modules/content-engine/workflows/ai/mock";

export async function generateStrategyV1(args: {
  brandName: string;
  brandBrain: unknown;
  intakeJson: unknown;
  sources: { type: "website" | "social"; label?: string; url: string }[];
  extractedDocs: { filename?: string | null; text?: string | null }[];
}): Promise<StrategyV1> {
  if (isMockAiEnabled()) {
    return mockStrategyV1({
      ...args,
      // Ensure we pass the BrandBrain type through the mock path.
      brandBrain: args.brandBrain as any,
    });
  }

  const openai = getOpenAI();

  const response = await openai.chat.completions.create({
    model: "gpt-4.1-mini",
    messages: [
      { role: "system", content: STRATEGY_GENERATE_V1_SYSTEM },
      {
        role: "user",
        content: STRATEGY_GENERATE_V1_USER(args),
      },
    ],
    response_format: { type: "json_object" },
    temperature: 0.45,
  });

  const raw = response.choices[0]?.message?.content;
  if (!raw) throw new Error("Empty AI response");

  const parsed = JSON.parse(raw);
  const validated = StrategyV1Schema.parse(parsed);
  return validated;
}

