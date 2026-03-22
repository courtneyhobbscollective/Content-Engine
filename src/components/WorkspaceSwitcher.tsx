"use client";

import { useRouter } from "next/navigation";
import { setWorkspaceCookie } from "@/lib/cookies";
import type { Workspace } from "@/types";

export function WorkspaceSwitcher({
  workspaces,
  selectedId,
}: {
  workspaces: Workspace[];
  selectedId: string;
}) {
  const router = useRouter();

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const id = e.target.value;
    await setWorkspaceCookie(id);
    router.refresh();
  }

  return (
    <label className="flex items-center gap-2 min-w-0">
      <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-charcoal/40 whitespace-nowrap hidden sm:inline shrink-0">
        Switch
      </span>
      <div className="relative min-w-0 max-w-[12rem] sm:max-w-[14rem]">
        <select
          value={selectedId}
          onChange={handleChange}
          aria-label="Workspace"
          className="w-full appearance-none cursor-pointer rounded-xl border border-charcoal/10 bg-white py-2 pl-3 pr-9 text-sm font-medium text-charcoal shadow-[0_1px_2px_rgba(45,45,45,0.04)] transition-colors hover:border-charcoal/18 focus:border-brass/50 focus:outline-none focus:ring-2 focus:ring-brass/25"
        >
          {workspaces.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
        <span
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-charcoal/35"
          aria-hidden
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </span>
      </div>
    </label>
  );
}
