import { z } from "zod";

/** Empty or whitespace OPENAI_API_KEY in .env must not fail the whole schema (Next merges env files). */
const optionalOpenAiKey = z.preprocess((val) => {
  if (val === undefined || val === null) return undefined;
  const s = String(val).trim();
  return s.length === 0 ? undefined : s;
}, z.string().min(10).optional());

/**
 * Accept common aliases so a typo doesn't break `env()` and force cryptic failures.
 * Unrecognised values → undefined (then we fall back to key presence only).
 */
const optionalAiMode = z.preprocess((val) => {
  if (val === undefined || val === null) return undefined;
  const s = String(val).toLowerCase().trim();
  if (s === "") return undefined;
  if (["mock", "false", "0", "off", "no"].includes(s)) return "mock";
  if (["real", "live", "true", "1", "on", "yes"].includes(s)) return "real";
  return undefined;
}, z.enum(["real", "mock"]).optional());

const EnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(10),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(10).optional(),
  OPENAI_API_KEY: optionalOpenAiKey,
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
  CONTENT_ENGINE_AI_MODE: optionalAiMode,
});

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    // Keep the error readable in server logs
    const message = parsed.error.issues
      .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${message}`);
  }
  cached = parsed.data;
  return cached;
}

