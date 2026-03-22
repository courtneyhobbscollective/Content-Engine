import { getSelectedWorkspaceId } from "@/lib/cookies";
import { getPostsForWorkspace } from "@/lib/posts";
import { ExportActions } from "@/components/ExportActions";
import { PostsList } from "@/components/PostsList";

export default async function ExportsPage() {
  const workspaceId = await getSelectedWorkspaceId();
  if (!workspaceId) return null;
  const allPosts = await getPostsForWorkspace(workspaceId);
  const approved = allPosts.filter((p) => p.status === "approved");

  return (
    <div>
      <h1 className="text-xl font-semibold text-charcoal mb-4">Exports</h1>
      <p className="text-sm text-charcoal/70 mb-6">
        Export approved posts as CSV or JSON. Send yourself a digest email of approved and pending items.
      </p>
      <ExportActions approvedPosts={approved} />
      <div className="mt-10">
        <h2 className="text-lg font-medium text-charcoal mb-3">All posts (approve/reject)</h2>
        <PostsList workspaceId={workspaceId} posts={allPosts} />
      </div>
    </div>
  );
}
