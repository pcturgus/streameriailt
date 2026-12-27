import { ImageResponse } from "next/og";
import { getChannelPage } from "@/lib/publicData";

export const alt = "Streameriai.Lt kanalas";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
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

// Šriftas su lietuviškomis raidėmis (numatytasis jų neturi)
const font = () => fetch("https://streameriai.lt/fonts/DejaVuSans-Bold.ttf").then((r) => r.arrayBuffer());

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [fontData, data] = await Promise.all([font(), getChannelPage(id).catch(() => null)]);
  const bg = "linear-gradient(135deg,#0B0F17 0%,#1b2350 60%,#3b2a7a 100%)";
  const fonts = [{ name: "DejaVu", data: fontData, weight: 700 as const, style: "normal" as const }];

  if (!data) {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: bg, color: "#fff", fontFamily: "DejaVu", fontSize: 96, fontWeight: 700 }}>
          Streameriai<span style={{ color: "#a5b4fc" }}>.Lt</span>
        </div>
      ),
      { ...size, fonts }
    );
  }

  const { ch, rank, rankTotal, stats } = data;
  const pl = PL[ch.platform] ?? PL.TWITCH;
  const av = await avatarData(ch.avatarUrl);
  const name = ch.displayName.length > 20 ? ch.displayName.slice(0, 19) + "…" : ch.displayName;
  const nameSize = name.length > 14 ? 76 : 96;
  const avg = rank?.avgViewers ? String(Math.round(rank.avgViewers)) : stats.length ? String(Math.round(stats.reduce((a, s) => a + s.avgViewers, 0) / stats.length)) : "–";
  const box = (big: string, small: string, color = "#fff") => (
    <div style={{ display: "flex", flexDirection: "column", padding: "18px 30px", borderRadius: 22, background: "rgba(255,255,255,0.08)", border: "2px solid rgba(255,255,255,0.14)", minWidth: 230 }}>
      <div style={{ display: "flex", fontSize: 60, color }}>{big}</div>
      <div style={{ display: "flex", fontSize: 24, color: "#c7d2fe", marginTop: 2 }}>{small}</div>
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "52px 64px", background: bg, color: "#fff", fontFamily: "DejaVu", fontWeight: 700 }}>
        <div style={{ display: "flex", fontSize: 34, color: "#c7d2fe" }}>
          Streameriai<span style={{ color: "#a5b4fc" }}>.Lt</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 44 }}>
          {av ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={av} width={210} height={210} alt="" style={{ borderRadius: 54, border: "5px solid rgba(255,255,255,0.35)" }} />
          ) : (
            <div style={{ display: "flex", width: 210, height: 210, borderRadius: 54, alignItems: "center", justifyContent: "center", fontSize: 110, background: "#4f46e5", border: "5px solid rgba(255,255,255,0.35)" }}>
              {ch.displayName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", fontSize: nameSize, lineHeight: 1.05 }}>{name}</div>
            <div style={{ display: "flex" }}>
              <div style={{ display: "flex", padding: "8px 26px", borderRadius: 999, background: pl.color, fontSize: 32 }}>{pl.label}</div>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 22 }}>
          {rank ? box(`#${rank.rank}`, `iš ${rankTotal} Lietuvos streamerių`, "#fcd34d") : box("–", "Reitingo vieta")}
          {rank ? box(rank.score.toFixed(1), "Reitingo taškai", "#a5b4fc") : null}
          {box(avg, "Vid. žiūrovai (30 d.)")}
        </div>
      </div>
    ),
    { ...size, fonts }
  );
}
