import OpenAI from "openai";
import { env } from "@/config/env";

let cached: OpenAI | null = null;

export function getOpenAI(): OpenAI {
  if (cached) return cached;
  const { OPENAI_API_KEY } = env();
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set. Use mock AI mode or provide the key.");
  }
  cached = new OpenAI({ apiKey: OPENAI_API_KEY });
  return cached;
}

