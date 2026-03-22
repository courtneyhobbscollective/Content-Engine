import Link from "next/link";
import { redirect } from "next/navigation";
import { getWorkspaces } from "@/lib/workspace";
import { getSelectedWorkspaceId } from "@/lib/cookies";
import { getUser } from "@/lib/auth";
import { signOut } from "@/lib/auth";
import { WorkspaceSwitcher } from "@/components/WorkspaceSwitcher";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  if (!user) redirect("/login");

  const workspaces = await getWorkspaces();
  const selectedId = await getSelectedWorkspaceId();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 pt-3 px-3 md:px-5 pb-1">
        <div className="max-w-6xl mx-auto rounded-2xl border border-charcoal/8 bg-white/90 shadow-[0_12px_48px_-24px_rgba(45,45,45,0.14)] backdrop-blur-md px-4 py-3 md:px-5 md:py-3.5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 md:gap-4 min-w-0">
              <Link
                href="/app/dashboard"
                className="group flex shrink-0 items-center gap-2 rounded-xl px-1 py-0.5 -ml-1 transition-colors hover:bg-charcoal/[0.03]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-charcoal/[0.06] text-brass shadow-sm ring-1 ring-charcoal/[0.06] transition group-hover:bg-brass/10">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                    />
                  </svg>
                </span>
                <span className="text-sm font-semibold text-charcoal leading-tight tracking-tight group-hover:text-brass transition-colors truncate max-w-[min(100%,14rem)] sm:max-w-none">
                  Collective Content Engine
                </span>
              </Link>

              <nav
                className="flex items-center gap-1 pl-3 md:pl-4 border-l border-charcoal/10"
                aria-label="Main"
              >
                <Link
                  href="/app/dashboard"
                  className="rounded-full px-3 py-1.5 text-xs font-semibold text-charcoal/55 hover:text-charcoal hover:bg-charcoal/[0.05] transition-colors"
                >
                  Home
                </Link>
                <Link
                  href="/app/brands"
                  className="rounded-full px-3 py-1.5 text-xs font-semibold text-charcoal/55 hover:text-charcoal hover:bg-charcoal/[0.05] transition-colors"
                >
                  Brands
                </Link>
              </nav>
            </div>

            <div className="flex flex-wrap items-center gap-2 md:gap-3 justify-end md:justify-end">
              {workspaces.length ? (
                <>
                  <WorkspaceSwitcher workspaces={workspaces} selectedId={selectedId ?? workspaces[0].id} />
                  <Link
                    href="/app/workspaces/new"
                    className="inline-flex items-center justify-center rounded-full border border-charcoal/12 bg-[#faf8f5]/80 px-3 py-1.5 text-xs font-semibold text-charcoal/75 shadow-sm hover:border-brass/35 hover:bg-white hover:text-charcoal transition-colors whitespace-nowrap"
                  >
                    + New workspace
                  </Link>
                </>
              ) : null}
              <form action={signOut} className="flex items-center">
                <button
                  type="submit"
                  className="rounded-full px-3 py-1.5 text-xs font-semibold text-charcoal/45 hover:text-charcoal hover:bg-charcoal/[0.06] transition-colors"
                >
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 md:px-6 py-6 md:py-8 max-w-6xl w-full mx-auto space-y-4">
        {!workspaces.length ? (
          <div className="rounded-3xl border border-charcoal/8 bg-white/90 shadow-[0_16px_48px_-28px_rgba(45,45,45,0.12)] px-6 py-8 md:px-8">
            <p className="text-sm text-charcoal/75 leading-relaxed max-w-lg">
              Create your first workspace to get started. Then you can add a brand and build your Brand Brain, strategy,
              and ideas—step by step.
            </p>
            <div className="mt-5">
              <a
                href="/app/workspaces/new"
                className="inline-flex items-center justify-center rounded-full bg-charcoal px-5 py-2.5 text-sm font-semibold text-[#faf8f5] shadow-md transition-all hover:bg-charcoal/90 hover:scale-[1.02] active:scale-[0.98]"
              >
                Create workspace
              </a>
            </div>
          </div>
        ) : null}
        {children}
      </main>
    </div>
  );
}
