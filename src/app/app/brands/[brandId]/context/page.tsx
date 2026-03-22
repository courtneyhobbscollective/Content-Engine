import { BrandIntakeV1Schema } from "@/modules/content-engine/schemas/brand-intake";
import { listBrandSources } from "@/modules/content-engine/data/repositories/brands";
import { listBrandDocuments } from "@/modules/content-engine/data/repositories/brandDocuments";
import { resolveBrandForUser } from "@/lib/brand-route";

export default async function BrandContextPage(props: { params: { brandId: string } }) {
  const brandId = props.params.brandId;
  const res = await resolveBrandForUser(brandId);
  if (!res.ok) return null;

  const { brand } = res;
  const [sources, documents] = await Promise.all([
    listBrandSources({ brandId }),
    listBrandDocuments({ brandId }),
  ]);

  const intake = BrandIntakeV1Schema.safeParse(brand.intake_json ?? {});

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-charcoal">Brand context</h2>
        <p className="text-sm text-charcoal/70 mt-1">
          Sources, uploaded documents, and saved intake used when generating Brand Brain and beyond.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-xl border border-charcoal/10 bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-charcoal">Sources</h3>
          <div className="space-y-3">
            {sources.length ? (
              sources.map((s) => (
                <div key={s.id} className="rounded-lg border border-charcoal/10 p-3">
                  <p className="text-xs font-semibold text-charcoal/70">
                    {s.type === "website" ? "Website" : "Social"} {s.label ? `· ${s.label}` : null}
                  </p>
                  <a
                    className="text-sm text-brass hover:underline break-all"
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {s.url}
                  </a>
                </div>
              ))
            ) : (
              <p className="text-sm text-charcoal/60">No sources saved.</p>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-charcoal/10 bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-charcoal">Documents</h3>
          {documents.length ? (
            <div className="space-y-3">
              {documents.map((d) => (
                <div key={d.id} className="rounded-lg border border-charcoal/10 p-3">
                  <p className="text-sm font-medium text-charcoal">{d.original_filename}</p>
                  <p className="text-xs text-charcoal/70">
                    {d.mime_type ?? "unknown"} · {(d.size_bytes ?? 0).toLocaleString()} bytes
                  </p>
                  <p className="text-xs text-charcoal/70">
                    Extraction status: <span className="font-medium">{d.extraction_status}</span>
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-charcoal/60">No documents uploaded.</p>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-charcoal/10 bg-white p-4 space-y-3">
        <h3 className="text-sm font-semibold text-charcoal">Brand intake (saved)</h3>
        {intake.success ? (
          <div className="text-sm text-charcoal/80 space-y-2">
            {intake.data.brand_summary ? <p>{intake.data.brand_summary}</p> : null}
            {intake.data.voice_name ? (
              <p>
                <span className="font-medium">Voice:</span> {intake.data.voice_name}
              </p>
            ) : null}
            {intake.data.audience?.primary?.length ? (
              <p>
                <span className="font-medium">Audience:</span> {intake.data.audience.primary.join(", ")}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-charcoal/60">Saved intake could not be parsed.</p>
        )}
      </section>
    </div>
  );
}
