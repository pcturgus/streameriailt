import { ImageResponse } from "next/og";
import { getChannelPage } from "@/lib/publicData";

// Įdedamas ženkliukas: https://streameriai.lt/zenkliukas/<kanalo id> – visada rodo dabartinę vietą reitinge
export const revalidate = 3600;

const PL: Record<string, { label: string; color: string }> = {
  TWITCH: { label: "Twitch", color: "#9146FF" },
  KICK: { label: "Kick", color: "#2f9e1a" },
  YOUTUBE: { label: "YouTube", color: "#d11414" },
};

async function avatarData(url: string | null): Promise<string | null> {
  if (!url || !url.startsWith("https://")) return null;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(2500) });
    if (!r.ok) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 600_000) return null;
    // generatorius supranta tik PNG / JPEG / GIF (pvz. WebP jį sugadintų) – pagal failo pradžią
    const mime = buf[0] === 0x89 && buf[1] === 0x50 ? "image/png" : buf[0] === 0xff && buf[1] === 0xd8 ? "image/jpeg" : buf[0] === 0x47 && buf[1] === 0x49 ? "image/gif" : null;
    if (!mime) return null;
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

const font = () => fetch("https://streameriai.lt/fonts/DejaVuSans-Bold.ttf").then((r) => r.arrayBuffer());

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [fontData, data] = await Promise.all([font(), getChannelPage(id).catch(() => null)]);
  if (!data) return new Response("Kanalas nerastas", { status: 404 });
  const { ch, rank, rankTotal } = data;
  const pl = PL[ch.platform] ?? PL.TWITCH;
  const av = await avatarData(ch.avatarUrl);
  const name = ch.displayName.length > 16 ? ch.displayName.slice(0, 15) + "…" : ch.displayName;
  const W = 600, H = 160;

  const img = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", padding: "0 26px", background: "linear-gradient(135deg,#0B0F17 0%,#1b2350 60%,#3b2a7a 100%)", color: "#fff", fontFamily: "DejaVu", fontWeight: 700, border: "3px solid rgba(165,180,252,0.35)", borderRadius: 28 }}>
        {av ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={av} width={104} height={104} alt="" style={{ borderRadius: 26, border: "3px solid rgba(255,255,255,0.35)" }} />
        ) : (
          <div style={{ display: "flex", width: 104, height: 104, borderRadius: 26, alignItems: "center", justifyContent: "center", fontSize: 56, background: "#4f46e5" }}>{ch.displayName.slice(0, 1).toUpperCase()}</div>
        )}
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 22, flex: 1 }}>
          <div style={{ display: "flex", fontSize: 20, color: "#c7d2fe" }}>
            Streameriai<span style={{ color: "#a5b4fc" }}>.Lt</span>
          </div>
          <div style={{ display: "flex", fontSize: name.length > 11 ? 34 : 42, lineHeight: 1.1, marginTop: 4 }}>{name}</div>
          <div style={{ display: "flex", marginTop: 8 }}>
            <div style={{ display: "flex", padding: "3px 14px", borderRadius: 999, background: pl.color, fontSize: 18 }}>{pl.label}</div>
          </div>
        </div>
        {rank ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginLeft: 12 }}>
            <div style={{ display: "flex", fontSize: 66, color: "#fcd34d", lineHeight: 1 }}>#{rank.rank}</div>
            <div style={{ display: "flex", fontSize: 15, color: "#c7d2fe", marginTop: 4 }}>iš {rankTotal} reitinge</div>
          </div>
        ) : null}
      </div>
    ),
    { width: W, height: H, fonts: [{ name: "DejaVu", data: fontData, weight: 700, style: "normal" }] }
  );
  const buf = await img.arrayBuffer();
  return new Response(buf, {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400", "Access-Control-Allow-Origin": "*" },
  });
}
