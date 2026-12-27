// Avataras kortelėms / ženkliukams: PNG, JPEG ir GIF naudojami kaip yra, kiti formatai (pvz. WebP) paverčiami PNG.
export async function ogAvatar(url: string | null): Promise<string | null> {
  if (!url || !url.startsWith("https://")) return null;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!r.ok) return null;
    let buf: Buffer = Buffer.from(await r.arrayBuffer());
    if (buf.length > 1_500_000) return null;
    const mime = (b: Buffer) =>
      b[0] === 0x89 && b[1] === 0x50 ? "image/png" : b[0] === 0xff && b[1] === 0xd8 ? "image/jpeg" : b[0] === 0x47 && b[1] === 0x49 ? "image/gif" : null;
    let m = mime(buf);
    if (!m) {
      try {
        const sharp = (await import("sharp")).default;
        buf = await sharp(buf).resize(256, 256, { fit: "cover" }).png().toBuffer();
        m = "image/png";
      } catch {
        return null; // keitiklio nėra arba formatas nesuprantamas – rodoma raidė
      }
    }
    return `data:${m};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}
