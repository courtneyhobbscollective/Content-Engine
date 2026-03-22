export async function crawlUrlTextV1(args: {
  url: string;
  timeoutMs?: number;
  maxChars?: number;
}): Promise<{ title?: string; text: string | null }> {
  const { url } = args;
  const timeoutMs = args.timeoutMs ?? 15_000;
  const maxChars = args.maxChars ?? 20_000;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        // Helps some CDNs serve HTML instead of blocking bots.
        "User-Agent": "Mozilla/5.0 (compatible; CollectiveContentEngine/1.0)",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });

    const contentType = res.headers.get("content-type") ?? "";
    const raw = await res.text();

    // If it's not HTML, we can still try stripping tags (no-op-ish) and keep text.
    const { title, text } = extractTextFromHtml(raw);

    const trimmed = text ? text.slice(0, maxChars) : null;
    return { title, text: trimmed };
  } catch {
    return { text: null };
  } finally {
    clearTimeout(timeout);
  }
}

function extractTextFromHtml(html: string): { title?: string; text: string } {
  // Remove scripts/styles/noscript to avoid garbage from the DOM.
  const withoutScripts = html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?>[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");

  const title = extractMetaTitle(withoutScripts) ?? extractHtmlTitle(withoutScripts);

  // Convert some common block tags to spaces so they don't smash together.
  const withBlockSpacing = withoutScripts
    .replace(/<\/(p|div|br|li|tr|h1|h2|h3|h4|h5|h6|section|article)>/gi, " ")
    .replace(/<(p|div|br|li|tr|h1|h2|h3|h4|h5|h6|section|article)>/gi, " ");

  // Strip remaining tags.
  const text = decodeHtmlEntities(withBlockSpacing.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());

  return { title, text };
}

function extractHtmlTitle(html: string): string | undefined {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const t = m?.[1]?.trim();
  return t ? t : undefined;
}

function extractMetaTitle(html: string): string | undefined {
  const og = extractMetaTag(html, /property=["']og:title["']/i);
  if (og) return og;
  const twitter = extractMetaTag(html, /name=["']twitter:title["']/i);
  if (twitter) return twitter;
  return undefined;
}

function extractMetaDescription(html: string): string | undefined {
  const d = extractMetaTag(html, /name=["']description["']/i);
  if (d) return d;
  const og = extractMetaTag(html, /property=["']og:description["']/i);
  return og ?? undefined;
}

function extractMetaTag(html: string, matcher: RegExp): string | undefined {
  // Find: <meta ... content="...">
  const re = new RegExp(`<meta[^>]*${matcher.source}[^>]*content=["']([^"']+)["'][^>]*>`, "i");
  const m = html.match(re);
  const v = m?.[1]?.trim();
  return v ? v : undefined;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_m, n) => {
      const code = Number(n);
      return Number.isFinite(code) ? String.fromCharCode(code) : "";
    });
}

