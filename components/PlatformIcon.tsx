const BRAND: Record<string, string> = {
  TWITCH: "M11.571 4.714h1.715v5.143H11.571zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z",
  KICK: "M1.333 0h21.334V24H1.333V0zm14.28 6.012h-3.21v3.818L8.683 6.012H5.068v11.976h3.615v-3.818l3.72 3.818h3.21l-4.733-4.858 4.733-7.136z",
  YOUTUBE: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
};

const CHIP: Record<string, { bg: string; fg: string; label: string }> = {
  TWITCH: { bg: "#9146FF", fg: "#ffffff", label: "Twitch" },
  KICK: { bg: "#53FC18", fg: "#000000", label: "Kick" },
  YOUTUBE: { bg: "#FF0000", fg: "#ffffff", label: "YouTube" },
};

// Platformos ženkliukas (vietoj užrašo): kvadratas platformos spalva su jos logotipu
export default function PlatformIcon({ platform, size = 20 }: { platform: string; size?: number }) {
  const c = CHIP[platform];
  const d = BRAND[platform];
  if (!c || !d) return null;
  return (
    <span role="img" aria-label={c.label} title={c.label} className="inline-flex items-center justify-center shrink-0" style={{ width: size, height: size, borderRadius: size * 0.28, background: c.bg, color: c.fg }}>
      <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: size * 0.62, height: size * 0.62 }} aria-hidden="true"><path d={d} /></svg>
    </span>
  );
}
