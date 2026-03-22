"use client";

import { useFormStatus } from "react-dom";
import { generateBrandBrainAction } from "@/app/app/brands/[brandId]/actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-brass px-4 py-2 text-sm font-semibold text-charcoal hover:bg-brass/90 disabled:opacity-70 disabled:hover:bg-brass"
    >
      {pending ? (
        <span className="inline-flex items-center justify-center gap-2">
          <span className="w-4 h-4 rounded-full border-2 border-charcoal/30 border-t-charcoal animate-spin" />
          Generating brain…
        </span>
      ) : (
        "Generate Brand Brain"
      )}
    </button>
  );
}

/** Compact form for embeds; the main flow uses BrandBrainWizard. */
export function GenerateBrandBrainForm(props: { brandId: string }) {
  return (
    <form action={generateBrandBrainAction} className="flex-shrink-0">
      <input type="hidden" name="brandId" value={props.brandId} />
      <SubmitButton />
    </form>
  );
}

