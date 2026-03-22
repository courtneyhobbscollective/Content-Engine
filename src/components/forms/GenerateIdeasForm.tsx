"use client";

import { useFormStatus } from "react-dom";
import { generateIdeasAction } from "@/app/app/brands/[brandId]/actions";

export function GenerateIdeasForm(props: {
  brandId: string;
  planningPeriodLabel: string;
}) {
  return (
    <form
      action={generateIdeasAction}
      className="flex-shrink-0 space-y-3 w-full max-w-md"
    >
      <input type="hidden" name="brandId" value={props.brandId} />
      <input type="hidden" name="planningPeriodType" value="month" />

      <IdeasPendingNotice />

      <label className="block">
        <span className="text-xs text-charcoal/70">Month / period label</span>
        <input
          name="planningPeriodLabel"
          defaultValue={props.planningPeriodLabel}
          className="mt-1 block w-full rounded-lg border border-charcoal/20 px-3 py-2 text-sm"
        />
      </label>

      <label className="block">
        <span className="text-xs text-charcoal/70">
          Total ideas this period (4–80)
        </span>
        <input
          name="totalIdeas"
          type="number"
          min={4}
          max={80}
          defaultValue={12}
          className="mt-1 block w-full rounded-lg border border-charcoal/20 px-3 py-2 text-sm"
        />
      </label>

      <fieldset className="rounded-lg border border-charcoal/15 p-3 space-y-2">
        <legend className="text-xs font-semibold text-charcoal/80 px-1">
          Format mix (optional — leave all 0 for AI to choose)
        </legend>
        <p className="text-xs text-charcoal/55">
          Target counts per asset type. If the sum doesn’t match your total, the
          model will approximate.
        </p>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="flex flex-col gap-0.5">
            <span className="text-charcoal/70">Graphic</span>
            <input
              name="fmt_graphic"
              type="number"
              min={0}
              max={60}
              defaultValue={0}
              className="rounded border border-charcoal/20 px-2 py-1.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="text-charcoal/70">Carousel</span>
            <input
              name="fmt_carousel"
              type="number"
              min={0}
              max={60}
              defaultValue={0}
              className="rounded border border-charcoal/20 px-2 py-1.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="text-charcoal/70">Short video</span>
            <input
              name="fmt_short_video"
              type="number"
              min={0}
              max={60}
              defaultValue={0}
              className="rounded border border-charcoal/20 px-2 py-1.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="text-charcoal/70">Longform</span>
            <input
              name="fmt_longform"
              type="number"
              min={0}
              max={60}
              defaultValue={0}
              className="rounded border border-charcoal/20 px-2 py-1.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-0.5 col-span-2">
            <span className="text-charcoal/70">Image</span>
            <input
              name="fmt_image"
              type="number"
              min={0}
              max={60}
              defaultValue={0}
              className="rounded border border-charcoal/20 px-2 py-1.5 text-sm max-w-[50%]"
            />
          </label>
        </div>
      </fieldset>

      <IdeasSubmitButton />
    </form>
  );
}

function IdeasPendingNotice() {
  const { pending } = useFormStatus();
  if (!pending) return null;
  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-3 space-y-2">
      <div className="flex items-center gap-3">
        <span className="w-5 h-5 rounded-full border-2 border-charcoal/30 border-t-charcoal animate-spin" />
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-charcoal">Generating ideas…</p>
          <p className="text-xs text-charcoal/65">
            Using your saved Brand Brain + Strategy + pillars. This can take 30–90 seconds.
          </p>
        </div>
      </div>
      <div className="h-2 w-full rounded bg-charcoal/10 overflow-hidden">
        <div className="h-full w-2/3 bg-brass/70 animate-pulse rounded" />
      </div>
    </div>
  );
}

function IdeasSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-brass px-4 py-2 text-sm font-semibold text-charcoal hover:bg-brass/90 w-full disabled:opacity-70 disabled:hover:bg-brass disabled:cursor-not-allowed"
      >
        {pending ? (
          <span className="inline-flex items-center justify-center gap-2">
            <span className="w-4 h-4 rounded-full border-2 border-charcoal/30 border-t-charcoal animate-spin" />
            Generating ideas…
          </span>
        ) : (
          "Generate Ideas"
        )}
      </button>
      <p className="text-xs text-charcoal/55">
        {pending
          ? "Generating… please don’t refresh."
          : "Ideas are generated with your active Brand Brain + Strategy + pillars."}
      </p>
    </>
  );
}

