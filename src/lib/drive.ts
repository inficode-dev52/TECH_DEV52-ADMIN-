export function toEmbedUrl(url: string): string | null {
  try { const u = new URL(url.trim()); if (!/(^|\.)drive\.google\.com$/.test(u.hostname)) return null;
    const m = u.pathname.match(/\/file\/d\/([\w-]{10,})/) ; const id = m?.[1] || u.searchParams.get("id");
    return id && /^[\w-]{10,}$/.test(id) ? `https://drive.google.com/file/d/${id}/preview` : null; } catch { return null; }
}
