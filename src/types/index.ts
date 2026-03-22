export type BrandPack = {
  brand_name: string;
  voice_name: string;
  positioning: string;
  pillars: string[];
  tone: {
    adjectives: string[];
    do: string[];
    dont: string[];
    banned_phrases: string[];
  };
  platform_rules: {
    linkedin: { hashtags_max: number; length_words_target: [number, number] };
    instagram: { hashtags_max: number; length_words_target: [number, number] };
    twitter: { hashtags_max: number; thread: boolean };
    substack: { enabled: boolean };
  };
};

export type ContentPlanConfig = {
  posts_per_month: number;
  proactive_percentage: number;
  reactive_percentage: number;
  asset_mix: {
    short_video: number;
    image: number;
    graphic: number;
    carousel: number;
    longform: number;
  };
};

export type GeneratedPost = {
  platform: "linkedin" | "instagram" | "twitter" | "substack";
  asset_type: "image" | "graphic" | "carousel" | "short_video" | "longform";
  pillar?: string;
  hook: string;
  caption: string;
  hashtags: string[];
  source_section: string;
  confidence_score: number;
  tl_dr?: string;
  section_headings?: string[];
  cta?: string;
};

export type GeneratedOutput = {
  month_label: string;
  posts: GeneratedPost[];
};

export type Workspace = { id: string; name: string; created_at?: string };
export type WorkspaceMember = { id: string; workspace_id: string; user_id: string; role: string };
export type PostStatus = "pending" | "approved" | "rejected";

export type DbPost = {
  id: string;
  workspace_id: string;
  generation_id: string | null;
  platform: string;
  asset_type: string;
  hook: string | null;
  caption: string;
  hashtags_json: string[];
  source_section: string | null;
  confidence_score: number | null;
  status: PostStatus;
  edited_caption: string | null;
  pillar: string | null;
  created_at: string;
};
