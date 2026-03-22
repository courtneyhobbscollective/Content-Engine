import { z } from "zod";

export const PlatformSchema = z.enum(["linkedin", "instagram", "twitter", "substack", "all"]);
export type Platform = z.infer<typeof PlatformSchema>;

export const FunnelStageSchema = z.enum(["awareness", "consideration", "conversion", "retention"]);
export type FunnelStage = z.infer<typeof FunnelStageSchema>;

