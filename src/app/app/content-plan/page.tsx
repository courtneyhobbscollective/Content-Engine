import { getSelectedWorkspaceId } from "@/lib/cookies";
import { getContentPlan } from "@/lib/workspace";
import { ContentPlanEditor } from "@/components/ContentPlanEditor";
import type { ContentPlanConfig } from "@/types";

const defaultConfig: ContentPlanConfig = {
  posts_per_month: 30,
  proactive_percentage: 70,
  reactive_percentage: 30,
  asset_mix: {
    short_video: 40,
    image: 30,
    graphic: 20,
    carousel: 10,
    longform: 0,
  },
};

export default async function ContentPlanPage() {
  const workspaceId = await getSelectedWorkspaceId();
  if (!workspaceId) return null;
  const plan = await getContentPlan(workspaceId);
  const initial = (plan?.json as ContentPlanConfig) ?? defaultConfig;

  return (
    <div>
      <h1 className="text-xl font-semibold text-charcoal mb-4">Content Plan Config</h1>
      <p className="text-sm text-charcoal/70 mb-4">
        Monthly post targets and asset mix. Used by Proactive and Reactive engines.
      </p>
      <ContentPlanEditor workspaceId={workspaceId} initialConfig={initial} />
    </div>
  );
}
