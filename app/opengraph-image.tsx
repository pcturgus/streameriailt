import { ImageResponse } from "next/og";

export const alt = "Streameriai.Lt";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Be lietuviškų raidžių, nes numatytas ImageResponse šriftas jų neturi
export default function Image() {
  const chip = (t: string, c: string) => (
    <div style={{ display: "flex", padding: "10px 26px", borderRadius: 999, background: c, color: "#fff", fontSize: 34, fontWeight: 700 }}>{t}</div>
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "linear-gradient(135deg,#0B0F17 0%,#1b2350 60%,#3b2a7a 100%)", color: "#fff" }}>
        <div style={{ display: "flex", fontSize: 112, fontWeight: 800, letterSpacing: -3 }}>
          Streameriai<span style={{ color: "#a5b4fc" }}>.Lt</span>
        </div>
        <div style={{ display: "flex", fontSize: 44, color: "#c7d2fe", marginTop: 8 }}>Lietuvos gyvos transliacijos, TOP ir klipai</div>
        <div style={{ display: "flex", gap: 18, marginTop: 56 }}>
          {chip("Twitch", "#9146FF")}
          {chip("Kick", "#2b8a0e")}
          {chip("YouTube", "#d11414")}
        </div>
      </div>
    ),
    size
  );
}
