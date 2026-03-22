import { NewBrandWizard } from "@/components/new-brand/NewBrandWizard";

export default function NewBrandPage({
  searchParams,
}: {
  searchParams?: { error?: string };
}) {
  const initialError = searchParams?.error?.toString().trim() || "";

  return <NewBrandWizard initialError={initialError} />;
}
