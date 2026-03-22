import Link from "next/link";
import { getSelectedWorkspaceId } from "@/lib/cookies";
import { listBrandsForWorkspace } from "@/modules/content-engine/data/repositories/brands";

export default async function BrandsPage() {
  const workspaceId = await getSelectedWorkspaceId();
  if (!workspaceId) {
    return (
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold text-charcoal">Brands</h1>
        <p className="text-charcoal/70">Select or create a workspace first.</p>
        <Link href="/app/workspaces/new" className="text-sm text-brass hover:underline">
          Create workspace
        </Link>
      </div>
    );
  }

  const brands = await listBrandsForWorkspace({ workspaceId });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-charcoal">Brands</h1>
          <p className="text-charcoal/70 max-w-2xl mt-1">
            Brands belong to the workspace selected in the header (not the dropdown label itself—
            <span className="font-medium text-charcoal/80">that switcher is your workspace</span>). Open a brand
            below for Brand Brain, strategy, and ideas.
          </p>
        </div>
        <Link
          href="/app/brands/new"
          className="inline-flex justify-center rounded-lg bg-brass px-4 py-2 text-sm font-semibold text-charcoal hover:bg-brass/90 shrink-0"
        >
          New brand
        </Link>
      </div>

      {brands.length === 0 ? (
        <div className="rounded-xl border border-charcoal/10 bg-white p-6 space-y-3">
          <p className="text-charcoal/80">No brands in this workspace yet.</p>
          <Link href="/app/brands/new" className="text-sm text-brass hover:underline font-medium">
            Create your first brand →
          </Link>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {brands.map((b) => (
            <li key={b.id}>
              <Link
                href={`/app/brands/${b.id}`}
                className="block rounded-xl border border-charcoal/10 bg-white p-4 hover:border-brass/40 hover:bg-charcoal/[0.02] transition-colors"
              >
                <p className="font-semibold text-charcoal">{b.name}</p>
                <p className="text-sm text-charcoal/60 mt-1">
                  {[b.industry, b.country].filter(Boolean).join(" · ") || "Brand workspace"}
                </p>
                <p className="text-xs text-charcoal/45 mt-2 font-mono truncate" title={b.id}>
                  {b.id}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
