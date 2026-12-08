import type { Metadata } from "next";
import { currentUser } from "@/lib/session";
import VipEditor from "./VipEditor";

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
    <main className="min-h-screen bg-[#0B0F17] text-slate-100">
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
        <a href="/" className="text-xs text-indigo-400 hover:text-indigo-300">← Grįžti į Streameriai.Lt</a>
        <h1 className="text-3xl font-extrabold text-white mt-6 mb-2">VIP kortelė</h1>
        <p className="text-sm text-slate-400 mb-8">Čia galite pakeisti, ką lankytojai mato jūsų kanalo puslapyje: aprašymą, tvarkaraštį ir nuorodas.</p>
        {user ? (
          <VipEditor />
        ) : (
          <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-5">
            <p className="text-sm text-slate-300 mb-4">Prisijunkite su platforma, kurioje yra jūsų VIP kanalas.</p>
            <div className="flex flex-wrap gap-2">
              {LOGIN.map(([href, label, cls]) => (
                <a key={href} href={href} className={`px-4 py-2 rounded-lg text-xs font-semibold ${cls}`}>Prisijungti su {label}</a>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
