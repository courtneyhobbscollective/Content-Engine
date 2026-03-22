import { redirect } from "next/navigation";
import { BrandWelcomeClient } from "@/components/wizard/BrandWelcomeClient";
import { resolveBrandForUser } from "@/lib/brand-route";

export default async function BrandWelcomePage(props: { params: { brandId: string } }) {
  const brandId = props.params.brandId;
  const res = await resolveBrandForUser(brandId);
  if (!res.ok) {
    redirect("/app/dashboard");
  }

  return <BrandWelcomeClient brandId={brandId} brandName={res.brand.name} />;
}
