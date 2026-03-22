/**
 * Fetches a public URL and extracts lightweight signals for brand onboarding:
 * text sample, meta tags, obvious hex colours, font hints, hero/social images.
 * Best-effort only — many sites block bots or load content client-side.
 */

function normalizeUrl(raw: string): string {
  const t = raw.trim();
  if (!t) return "";
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t}`;
}

function stripScripts(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, " ")
    .replace(/<noscript[\s\S]*?>[\s\S]*?<\/noscript>/gi, " ");
}

function extractTitle(html: string): string | undefined {
  const og = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
  if (og?.[1]) return decodeEntities(og[1].trim());
  const tw = html.match(/<meta[^>]*name=["']twitter:title["'][^>]*content=["']([^"']+)["']/i);
  if (tw?.[1]) return decodeEntities(tw[1].trim());
  const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return t?.[1] ? decodeEntities(t[1].trim()) : undefined;
}

function extractMetaDescription(html: string): string | undefined {
  const d = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
  if (d?.[1]) return decodeEntities(d[1].trim());
  const og = html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i);
  return og?.[1] ? decodeEntities(og[1].trim()) : undefined;
}

function extractThemeColor(html: string): string | undefined {
  const m = html.match(/<meta[^>]*name=["']theme-color["'][^>]*content=["']([^"']+)["']/i);
  return m?.[1]?.trim();
}

function extractOgImages(html: string, baseUrl: string): string[] {
  const out: string[] = [];
  const re = /<meta[^>]*property=["']og:image(?::url)?["'][^>]*content=["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const u = resolveUrl(baseUrl, m[1].trim());
    if (u && !out.includes(u)) out.push(u);
    if (out.length >= 5) break;
  }
  const tw = html.match(/<meta[^>]*name=["']twitter:image["'][^>]*content=["']([^"']+)["']/i);
  if (tw?.[1]) {
    const u = resolveUrl(baseUrl, tw[1].trim());
    if (u && !out.includes(u)) out.push(u);
  }
  return out.slice(0, 5);
}

function resolveUrl(base: string, href: string): string {
  try {
    return new URL(href, base).href;
  } catch {
    return href;
  }
}

function extractHexColors(html: string, max = 12): string[] {
  const set = new Set<string>();
  const re = /#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    let h = m[0];
    if (h.length === 4) {
      const r = h[1];
      const g = h[2];
      const b = h[3];
      h = `#${r}${r}${g}${g}${b}${b}`;
    }
    set.add(h.toLowerCase());
    if (set.size >= max) break;
  }
  return Array.from(set);
}

function extractFontHints(html: string, max = 16): string[] {
  const families = new Set<string>();
  const re = /font-family\s*:\s*([^;}"']+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const raw = m[1]
      .split(",")[0]
      .replace(/['"]/g, "")
      .trim();
    if (raw && raw.length > 1 && raw.length < 100) families.add(raw);
    if (families.size >= max) break;
  }
  const google = Array.from(html.matchAll(/fonts\.googleapis\.com\/css2?\?[^"']*family=([^&"']+)/gi));
  for (const g of google) {
    const name = decodeURIComponent(g[1].replace(/\+/g, " ")).split(":")[0].trim();
    if (name) families.add(name);
    if (families.size >= max) break;
  }
  return Array.from(families).slice(0, max);
}

function htmlToPlainText(html: string, maxChars: number): string {
  const withoutStyle = html.replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, " ");
  const withBlock = withoutStyle
    .replace(/<\/(p|div|br|li|tr|h1|h2|h3|h4|h5|h6|section|article)>/gi, " ")
    .replace(/<(p|div|br|li|tr|h1|h2|h3|h4|h5|h6|section|article)>/gi, " ");
  const text = decodeEntities(withBlock.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  return text.slice(0, maxChars);
}

function decodeEntities(input: string): string {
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

export type WebsiteSnapshotV1 = {
  source_url: string;
  fetched_at: string;
  http_status?: number;
  page_title?: string;
  meta_description?: string;
  theme_color?: string;
  og_image_urls: string[];
  detected_hex_colors: string[];
  font_families_sample: string[];
  page_text_excerpt: string;
};

export async function fetchWebsiteSnapshotV1(args: {
  url: string;
  timeoutMs?: number;
  maxHtmlChars?: number;
  maxTextChars?: number;
}): Promise<WebsiteSnapshotV1 | null> {
  const source_url = normalizeUrl(args.url);
  if (!source_url) return null;

  const timeoutMs = args.timeoutMs ?? 20_000;
  const maxHtmlChars = args.maxHtmlChars ?? 120_000;
  const maxTextChars = args.maxTextChars ?? 12_000;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(source_url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; CollectiveContentEngine/1.0; +https://example.invalid)",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });

    const raw = await res.text();
    const html = raw.length > maxHtmlChars ? raw.slice(0, maxHtmlChars) : raw;
    const forParse = stripScripts(html);

    const page_title = extractTitle(forParse);
    const meta_description = extractMetaDescription(forParse);
    const theme_color = extractThemeColor(forParse);
    const og_image_urls = extractOgImages(forParse, source_url);
    const detected_hex_colors = extractHexColors(forParse + theme_color, 12);
    const font_families_sample = extractFontHints(forParse, 16);
    const page_text_excerpt = htmlToPlainText(forParse, maxTextChars);

    return {
      source_url,
      fetched_at: new Date().toISOString(),
      http_status: res.status,
      page_title,
      meta_description,
      theme_color,
      og_image_urls,
      detected_hex_colors,
      font_families_sample,
      page_text_excerpt,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
