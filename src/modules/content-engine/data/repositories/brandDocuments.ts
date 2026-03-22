import crypto from "crypto";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const BRAND_DOCS_BUCKET = "brand-docs";

function isLikelyTextFile(args: { mimeType?: string | null; originalFilename?: string | null }) {
  const mimeType = args.mimeType ?? "";
  const name = (args.originalFilename ?? "").toLowerCase();
  if (mimeType.startsWith("text/")) return true;
  if (name.endsWith(".txt") || name.endsWith(".md") || name.endsWith(".csv") || name.endsWith(".json"))
    return true;
  return false;
}

export async function uploadBrandDocuments(args: {
  brandId: string;
  files: Array<{
    name: string;
    type: string | null;
    size: number;
    arrayBuffer: () => Promise<ArrayBuffer>;
  }>;
}) {
  const serviceSupabase = await createServiceRoleClient();

  // Ensure bucket exists (idempotent). We do this at runtime to avoid brittle migrations.
  const { data: buckets } = await serviceSupabase.storage.listBuckets();
  const bucketExists = buckets?.some((b) => b.name === BRAND_DOCS_BUCKET) ?? false;
  if (!bucketExists) {
    const { error } = await serviceSupabase.storage.createBucket(BRAND_DOCS_BUCKET, {
      public: false,
    });
    // If the bucket already exists due to race, ignore.
    if (error && !String(error.message ?? "").toLowerCase().includes("already exists")) {
      throw error;
    }
  }

  const dbSupabase = await createServerSupabaseClient();

  const documents = [];
  for (const file of args.files) {
    const bytes = Buffer.from(await file.arrayBuffer());
    const mimeType = file.type ?? null;

    const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${args.brandId}/${crypto.randomUUID()}-${safeName}`;

    const uploadType = mimeType ?? "application/octet-stream";
    const { error: uploadError } = await serviceSupabase.storage
      .from(BRAND_DOCS_BUCKET)
      .upload(storagePath, bytes, { contentType: uploadType, upsert: false });
    if (uploadError) throw uploadError;

    let extractedText: string | null = null;
    let extractionStatus: "pending" | "succeeded" | "failed" =
      isLikelyTextFile({ mimeType, originalFilename: file.name }) ? "pending" : "pending";

    // For MVP, extract text synchronously only for plain text inputs.
    if (isLikelyTextFile({ mimeType, originalFilename: file.name })) {
      try {
        const decoded = bytes.toString("utf8");
        // Keep storage bounded: prompts only need a summary preview initially.
        extractedText = decoded.slice(0, 20000);
        extractionStatus = "succeeded";
      } catch {
        extractedText = null;
        extractionStatus = "failed";
      }
    }

    const { data, error: insertError } = await dbSupabase
      .from("brand_documents")
      .insert({
        brand_id: args.brandId,
        storage_bucket: BRAND_DOCS_BUCKET,
        storage_path: storagePath,
        original_filename: file.name,
        mime_type: mimeType,
        size_bytes: file.size ?? bytes.byteLength,
        sha256,
        extraction_status: extractionStatus,
        extracted_text: extractedText,
        // created_by optional
      })
      .select("id")
      .single();

    if (insertError) throw insertError;
    documents.push(data);
  }

  return documents;
}

/** Metadata only — safe for layouts and list UIs (no large `extracted_text` column). */
export async function listBrandDocuments(args: { brandId: string }) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("brand_documents")
    .select("id, original_filename, mime_type, size_bytes, extraction_status, created_at")
    .eq("brand_id", args.brandId)
    .order("created_at", { ascending: true });
  return data ?? [];
}

/** Includes `extracted_text` for AI workflows only — can be very large. */
export async function listBrandDocumentsWithExtractedText(args: { brandId: string }) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("brand_documents")
    .select(
      "id, original_filename, mime_type, size_bytes, extraction_status, extracted_text, created_at"
    )
    .eq("brand_id", args.brandId)
    .order("created_at", { ascending: true });
  return data ?? [];
}

export async function deleteBrandCrawledDocumentByStoragePath(args: {
  brandId: string;
  storagePath: string;
}) {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("brand_documents")
    .delete()
    .eq("brand_id", args.brandId)
    .eq("storage_path", args.storagePath);
  if (error) throw error;
}

export async function upsertCrawledSourceDocument(args: {
  brandId: string;
  sourceId: string;
  url: string;
  label?: string | null;
  extractedTitle?: string;
  extractedText: string;
}) {
  const serviceSupabase = await createServiceRoleClient(); // ensures we can compute sha without RLS issues
  void serviceSupabase;

  const dbSupabase = await createServerSupabaseClient();

  const storageBucket = BRAND_DOCS_BUCKET;
  const storagePath = `crawled-sources/${args.sourceId}.html`;
  const originalFilename = args.label ? `Crawl: ${args.label}` : `Crawl: ${args.url}`;

  // Keep it idempotent: replace prior crawl for this same source.
  await deleteBrandCrawledDocumentByStoragePath({ brandId: args.brandId, storagePath });

  const extractedText = args.extractedText.slice(0, 20_000);
  const sha256 = crypto.createHash("sha256").update(extractedText).digest("hex");

  const { error } = await dbSupabase.from("brand_documents").insert({
    brand_id: args.brandId,
    storage_bucket: storageBucket,
    storage_path: storagePath,
    original_filename: originalFilename,
    mime_type: "text/html",
    size_bytes: extractedText.length,
    sha256,
    extraction_status: extractedText ? "succeeded" : "failed",
    extracted_text: extractedText || null,
  });
  if (error) throw error;
}

