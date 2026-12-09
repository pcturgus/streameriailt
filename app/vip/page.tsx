import type { Metadata } from "next";
import { currentUser } from "@/lib/session";
import VipEditor from "./VipEditor";
import { Reveal } from "@/components/ui/reveal";
import { MotionRoot, PressLink } from "@/components/ui/motion";

export const metadata: Metadata = { title: "VIP kortelė – Streameriai.Lt", robots: { index: false } };
export const dynamic = "force-dynamic";

const LOGIN = [
  ["/api/auth/twitch", "Twitch", "bg-[#9146FF] text-white"],
  ["/api/auth/kick", "Kick", "bg-[#53FC18] text-black"],
  ["/api/auth/google", "YouTube (Google)", "bg-[#FF0000] text-white"],
] as const;

export default async function VipPage() {
  const user = await currentUser().catch(() => null);
  return (
    <MotionRoot>
    <main className="min-h-screen text-slate-100">
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
        <a href="/" className="glass-input inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-indigo-300 hover:text-white transition-colors">← Grįžti į Streameriai.Lt</a>
        <Reveal>
          <h1 className="text-3xl font-extrabold mt-6 mb-2 bg-gradient-to-r from-amber-200 via-amber-300 to-orange-300 bg-clip-text text-transparent">VIP kortelė</h1>
          <p className="text-sm text-slate-400 mb-8">Čia galite pakeisti, ką lankytojai mato jūsų kanalo puslapyje: aprašymą, tvarkaraštį ir nuorodas.</p>
        </Reveal>
        {user ? (
          <VipEditor />
        ) : (
          <Reveal delay={0.1} className="glass-panel rounded-2xl p-5">
            <p className="text-sm text-slate-300 mb-4">Prisijunkite su platforma, kurioje yra jūsų VIP kanalas.</p>
            <div className="flex flex-wrap gap-2">
              {LOGIN.map(([href, label, cls]) => (
                <PressLink key={href} href={href} className={`px-4 py-2.5 rounded-xl text-xs font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] ${cls}`}>Prisijungti su {label}</PressLink>
              ))}
            </div>
          </Reveal>
        )}
      </div>
    </main>
    </MotionRoot>
  );
}
