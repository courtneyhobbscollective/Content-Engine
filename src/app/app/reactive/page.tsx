import { getSelectedWorkspaceId } from "@/lib/cookies";
import { ReactiveForm } from "@/components/ReactiveForm";
import { PostsList } from "@/components/PostsList";
import { getPostsForWorkspace } from "@/lib/posts";

export default async function ReactivePage() {
  const workspaceId = await getSelectedWorkspaceId();
  if (!workspaceId) return null;
  const posts = await getPostsForWorkspace(workspaceId, "reactive");

  return (
    <div>
      <h1 className="text-xl font-semibold text-charcoal mb-4">Reactive Engine</h1>
      <p className="text-sm text-charcoal/70 mb-6">
        Paste news items (JSON or plain text) and generate suggested reactive posts. Each suggestion is mapped to a brand pillar.
      </p>
      <ReactiveForm />
      <div className="mt-10">
        <h2 className="text-lg font-medium text-charcoal mb-3">Suggested posts</h2>
        <PostsList workspaceId={workspaceId} posts={posts} />
      </div>
    </div>
  );
}
