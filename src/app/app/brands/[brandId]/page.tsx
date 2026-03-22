import { redirect } from "next/navigation";

export default function BrandRootPage(props: { params: { brandId: string } }) {
  redirect(`/app/brands/${props.params.brandId}/overview`);
}
