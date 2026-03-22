"use client";

import { useFormStatus } from "react-dom";
import { generateStrategyAction } from "@/app/app/brands/[brandId]/actions";

export function GenerateStrategyForm(props: { brandId: string; isRegenerate?: boolean }) {
  const { pending } = useFormStatus();
  const label = props.isRegenerate ? "Regenerate Strategy" : "Generate Strategy";

  return (
    <form action={generateStrategyAction} className="flex-shrink-0">
      <input type="hidden" name="brandId" value={props.brandId} />

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-brass px-4 py-2 text-sm font-semibold text-charcoal hover:bg-brass/90 disabled:opacity-70 disabled:hover:bg-brass"
      >
        {pending ? (
          <span className="inline-flex items-center justify-center gap-2">
            <span className="w-4 h-4 rounded-full border-2 border-charcoal/30 border-t-charcoal animate-spin" />
            Generating strategy…
          </span>
        ) : (
          label
        )}
      </button>
    </form>
  );
}

