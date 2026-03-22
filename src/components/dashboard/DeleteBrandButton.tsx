"use client";

import { useFormStatus } from "react-dom";
import { deleteBrandAction } from "@/app/app/dashboard/actions";

function SubmitLabel() {
  const { pending } = useFormStatus();
  return pending ? "Removing…" : "Remove";
}

type Props = {
  brandId: string;
  brandName: string;
};

export function DeleteBrandButton({ brandId, brandName }: Props) {
  return (
    <form
      action={deleteBrandAction}
      className="shrink-0 flex items-center pr-3 py-3"
      onSubmit={(e) => {
        if (
          !window.confirm(
            `Remove “${brandName}”? This deletes the brand and all Brand Brain, strategy, and ideas for it. This can’t be undone.`,
          )
        ) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="brandId" value={brandId} />
      <button
        type="submit"
        className="rounded-xl border border-transparent px-3 py-2 text-xs font-medium text-charcoal/40 hover:text-rose-800 hover:bg-rose-50/90 hover:border-rose-200/80 transition-colors disabled:opacity-60"
        aria-label={`Remove brand ${brandName}`}
      >
        <SubmitLabel />
      </button>
    </form>
  );
}
