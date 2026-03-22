-- Seed default Interregnum brand pack and content plan
-- Depends on 001_schema_and_rls.sql (workspace a0000000-0000-0000-0000-000000000001)

INSERT INTO public.brand_packs (workspace_id, json, is_active, version) VALUES (
  'a0000000-0000-0000-0000-000000000001',
  '{
    "brand_name": "Interregnum",
    "voice_name": "Matt Stevens",
    "positioning": "A clear-eyed view of the space between—where institutions pause and people decide.",
    "pillars": ["Democratic renewal", "Civic trust", "Cross-aisle dialogue", "Policy clarity", "Narrative accountability"],
    "tone": {
      "adjectives": ["measured", "clear", "hopeful", "confronting", "trusted"],
      "do": ["Lead with evidence", "Acknowledge complexity", "Invite reflection", "Name tradeoffs"],
      "dont": ["Scream", "Punch down", "Oversimplify", "Tribal signal"],
      "banned_phrases": ["wake up", "sheeple", "obviously", "everyone knows"]
    },
    "platform_rules": {
      "linkedin": {"hashtags_max": 5, "length_words_target": [150, 350]},
      "instagram": {"hashtags_max": 15, "length_words_target": [80, 180]},
      "twitter": {"hashtags_max": 2, "thread": true},
      "substack": {"enabled": true}
    }
  }'::jsonb,
  true,
  1
);

INSERT INTO public.content_plans (workspace_id, json) VALUES (
  'a0000000-0000-0000-0000-000000000001',
  '{
    "posts_per_month": 30,
    "proactive_percentage": 70,
    "reactive_percentage": 30,
    "asset_mix": {
      "short_video": 40,
      "image": 30,
      "graphic": 20,
      "carousel": 10,
      "longform": 0
    }
  }'::jsonb
) ON CONFLICT (workspace_id) DO UPDATE SET json = EXCLUDED.json;
