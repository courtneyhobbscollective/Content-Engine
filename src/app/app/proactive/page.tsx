import { getSelectedWorkspaceId } from "@/lib/cookies";
import { ProactiveForm } from "@/components/ProactiveForm";
import { PostsList } from "@/components/PostsList";
import { getPostsForWorkspace } from "@/lib/posts";

export default async function ProactivePage() {
  const workspaceId = await getSelectedWorkspaceId();
  if (!workspaceId) return null;
  const posts = await getPostsForWorkspace(workspaceId, "proactive");

  return (
    <div>
      <h1 className="text-xl font-semibold text-charcoal mb-4">Proactive Engine</h1>
      <p className="text-sm text-charcoal/70 mb-6">
        Paste a long-form essay (up to ~30k words) and generate a monthly content plan with platform-specific drafts.
      </p>
      <ProactiveForm />
      <div className="mt-10">
        <h2 className="text-lg font-medium text-charcoal mb-3">Generated posts</h2>
        <PostsList workspaceId={workspaceId} posts={posts} />
      </div>
    </div>
  );
}
