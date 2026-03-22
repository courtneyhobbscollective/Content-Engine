import Link from "next/link";
import { listBrandDocuments } from "@/modules/content-engine/data/repositories/brandDocuments";
import { getContentAiMode } from "@/modules/content-engine/workflows/ai/mock";
import { BrandFlowShell } from "@/components/wizard/BrandFlowShell";
import { resolveBrandForUser } from "@/lib/brand-route";

export default async function BrandLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { brandId: string };
}) {
  const brandId = params.brandId;
  const res = await resolveBrandForUser(brandId);

  if (!res.ok) {
    // Always render {children} so Next can finish the RSC tree (omitting it can cause stuck navigations).
    if (res.reason === "no_workspace") {
      return (
        <div className="p-4 text-charcoal/70 space-y-4">
          <p>No workspace selected.</p>
          {children}
        </div>
      );
    }
    if (res.reason === "invalid_id") {
      return (
        <div className="space-y-3 p-4">
          <p className="text-charcoal/70">
            Brand URLs use an id (UUID), not the display name. Open a brand from your{" "}
            <Link href="/app/dashboard" className="text-brass hover:underline">
              dashboard
            </Link>
            .
          </p>
          {children}
        </div>
      );
    }
    return (
      <div className="space-y-3 p-4">
        <p className="text-charcoal/70">
          Brand not found or you do not have access. Open a brand from your{" "}
          <Link href="/app/dashboard" className="text-brass hover:underline">
            dashboard
          </Link>
          .
        </p>
        {children}
      </div>
    );
  }

  const { brand } = res;
  const documents = await listBrandDocuments({ brandId });
  const pendingExtractions = documents.filter((d) => d.extraction_status !== "succeeded");
  const aiMode = getContentAiMode();
  const brandDetailLine = `${brand.industry ? `${brand.industry} · ` : ""}${brand.country} · ${brand.timezone}`;

  return (
    <BrandFlowShell
      brandId={brandId}
      brandName={brand.name}
      brandDetailLine={brandDetailLine}
      aiMode={aiMode}
      pendingExtractions={pendingExtractions.length}
    >
      {children}
    </BrandFlowShell>
  );
}
