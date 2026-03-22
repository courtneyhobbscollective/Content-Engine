import Link from "next/link";
import { DeleteBrandButton } from "@/components/dashboard/DeleteBrandButton";
import { getSelectedWorkspaceId } from "@/lib/cookies";
import { listBrandsForWorkspace } from "@/modules/content-engine/data/repositories/brands";

export default async function DashboardPage(props: {
  searchParams?: { error?: string };
}) {
  const workspaceId = await getSelectedWorkspaceId();
  const brands = workspaceId ? await listBrandsForWorkspace({ workspaceId }) : [];
  const actionError = props.searchParams?.error?.toString().trim() ?? "";

  return (
    <div className="max-w-3xl mx-auto pb-16 md:pb-20">
      {actionError ? (
        <div
          className="mb-8 rounded-2xl border border-rose-200/90 bg-rose-50/90 px-5 py-4 text-sm text-rose-950 shadow-sm"
          role="alert"
        >
          <p className="font-semibold text-rose-900">Something went wrong</p>
          <p className="mt-1.5 text-rose-900/85 leading-relaxed break-words">{actionError}</p>
        </div>
      ) : null}

      {/* Hero — matches wizard kicker + headline rhythm */}
      <header className="text-center md:text-left mb-10 md:mb-12">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass">Home</p>
        <h1 className="mt-3 text-3xl md:text-4xl font-semibold text-charcoal leading-tight tracking-tight">
          Welcome back
        </h1>
        <p className="mt-3 text-lg text-charcoal/55 leading-relaxed max-w-xl mx-auto md:mx-0">
          Open a brand to pick up where you left off—Brand Brain, strategy, and ideas stay in one place.
        </p>
      </header>

      {/* Primary panel — WizardShell-style card */}
      <section className="rounded-3xl border border-charcoal/8 bg-white/90 shadow-[0_24px_80px_-28px_rgba(45,45,45,0.18)] backdrop-blur-sm px-6 py-9 md:px-10 md:py-11">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <h2 className="text-xl md:text-2xl font-semibold text-charcoal leading-snug">Your brands</h2>
            <p className="mt-1.5 text-sm text-charcoal/50 leading-relaxed">
              Everything for each client lives under its own card.
            </p>
          </div>
          {workspaceId ? (
            <Link
              href="/app/brands/new"
              className="inline-flex items-center justify-center self-start sm:self-auto rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-[#faf8f5] shadow-md transition-all duration-200 hover:bg-charcoal/90 hover:scale-[1.02] active:scale-[0.98] shrink-0"
            >
              + New brand
            </Link>
          ) : null}
        </div>

        {!workspaceId ? (
          <div className="rounded-2xl border border-dashed border-charcoal/15 bg-[#faf8f5]/80 px-6 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm border border-charcoal/8 text-charcoal/35 mb-4">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z"
                />
              </svg>
            </div>
            <p className="text-charcoal/75 font-medium">Choose a workspace first</p>
            <p className="mt-2 text-sm text-charcoal/50 max-w-sm mx-auto leading-relaxed">
              Use the workspace switcher in the header, or create a new one to get started.
            </p>
            <Link
              href="/app/workspaces/new"
              className="mt-6 inline-flex items-center justify-center rounded-full border border-charcoal/15 bg-white px-5 py-2.5 text-sm font-semibold text-charcoal shadow-sm hover:border-brass/40 hover:bg-[#faf8f5] transition-colors"
            >
              Create workspace
            </Link>
          </div>
        ) : brands.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-charcoal/15 bg-[#faf8f5]/80 px-6 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm border border-charcoal/8 text-brass/80 mb-4">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
            </div>
            <p className="text-charcoal/80 font-medium">No brands yet</p>
            <p className="mt-2 text-sm text-charcoal/50 max-w-sm mx-auto leading-relaxed">
              Add your first brand—we&apos;ll walk you through intake and Brand Brain step by step.
            </p>
            <Link
              href="/app/brands/new"
              className="mt-6 inline-flex items-center justify-center rounded-full bg-brass px-6 py-3 text-sm font-semibold text-charcoal shadow-sm hover:bg-brass/90 transition-colors"
            >
              Create your first brand
            </Link>
          </div>
        ) : (
          <>
            <ul className="space-y-3">
              {brands.map((b) => (
                <li key={b.id}>
                  <div className="group flex items-stretch rounded-2xl border border-charcoal/10 bg-white overflow-hidden shadow-[0_2px_12px_-4px_rgba(45,45,45,0.08)] transition-all duration-200 hover:border-brass/35 hover:shadow-[0_12px_40px_-16px_rgba(45,45,45,0.12)]">
                    <Link
                      href={`/app/brands/${b.id}`}
                      className="flex-1 min-w-0 flex items-center gap-3 p-4 md:p-5 hover:bg-[#faf8f5]/50 transition-colors"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-charcoal/[0.04] text-charcoal/40 group-hover:bg-brass/15 group-hover:text-charcoal/60 transition-colors">
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z"
                          />
                        </svg>
                      </span>
                      <span className="min-w-0 flex-1 text-left">
                        <span className="font-semibold text-charcoal group-hover:text-charcoal transition-colors line-clamp-2">
                          {b.name}
                        </span>
                        <span className="mt-0.5 block text-sm text-charcoal/50">
                          {[b.industry, b.country].filter(Boolean).join(" · ") || "Brand workspace"}
                        </span>
                      </span>
                      <span className="hidden sm:flex shrink-0 items-center text-charcoal/25 group-hover:text-brass/80 transition-colors">
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                        </svg>
                      </span>
                    </Link>
                    <DeleteBrandButton brandId={b.id} brandName={b.name} />
                  </div>
                </li>
              ))}
            </ul>

            <p className="mt-8 pt-6 border-t border-charcoal/[0.06] text-center text-sm text-charcoal/45">
              <Link href="/app/brands" className="font-medium text-brass hover:text-charcoal transition-colors">
                View full brands list
              </Link>
              <span className="text-charcoal/35"> · </span>
              <span className="text-charcoal/40">includes IDs for support</span>
            </p>
          </>
        )}
      </section>

      {/* Workspace shortcuts */}
      <section className="mt-8 md:mt-10">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-charcoal/40 mb-4">Workspace</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            href="/app/workspaces/new"
            className="group rounded-2xl border border-charcoal/10 bg-white/80 px-5 py-5 shadow-[0_8px_30px_-12px_rgba(45,45,45,0.1)] transition-all duration-200 hover:border-brass/30 hover:shadow-[0_16px_40px_-16px_rgba(45,45,45,0.14)]"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-charcoal group-hover:text-charcoal">
              New workspace
              <span className="text-charcoal/30 group-hover:text-brass transition-colors">→</span>
            </span>
            <p className="mt-2 text-sm text-charcoal/55 leading-relaxed">
              A separate space for another client, team, or engagement.
            </p>
          </Link>

          <div className="rounded-2xl border border-charcoal/8 bg-[#faf8f5]/60 px-5 py-5">
            <p className="text-sm font-semibold text-charcoal">Switch workspace</p>
            <p className="mt-2 text-sm text-charcoal/55 leading-relaxed">
              Use the <span className="font-medium text-charcoal/75">Workspace</span> menu in the header anytime—your
              place, your brands.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
