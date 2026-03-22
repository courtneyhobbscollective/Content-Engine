export default function IdeasPage() {
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold text-charcoal">Content ideas</h1>
      <p className="text-charcoal/70 max-w-2xl">
        Monthly ideas are generated from the strategy + pillars. In later phases, these can be scheduled, published,
        and measured.
      </p>
      <div className="rounded-xl border border-charcoal/10 bg-white p-4">
        <p className="text-sm text-charcoal/70">
          Scaffolded page. Next: select month, generate ideas, list by pillar, and store in `content_ideas`.
        </p>
      </div>
    </div>
  );
}

