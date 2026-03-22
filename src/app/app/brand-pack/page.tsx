import { getSelectedWorkspaceId } from "@/lib/cookies";
import { getActiveBrandPack } from "@/lib/workspace";
import { BrandPackEditor } from "@/components/BrandPackEditor";

export default async function BrandPackPage() {
  const workspaceId = await getSelectedWorkspaceId();
  if (!workspaceId) return null;
  const brandPack = await getActiveBrandPack(workspaceId);
  const initialJson = brandPack?.json ?? null;

  return (
    <div>
      <h1 className="text-xl font-semibold text-charcoal mb-4">Brand Pack</h1>
      <p className="text-sm text-charcoal/70 mb-4">
        Edit and save the active brand pack JSON for this workspace. Used by both Proactive and Reactive engines.
      </p>
      <BrandPackEditor workspaceId={workspaceId} initialJson={initialJson} />
    </div>
  );
}
