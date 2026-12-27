import type { Metadata } from "next";
import { currentUser } from "@/lib/session";
import ContactForm from "./ContactForm";
import MyMessages from "./MyMessages";
import { Reveal } from "@/components/ui/reveal";
import { MotionRoot, PressLink } from "@/components/ui/motion";

export const metadata: Metadata = {
  title: "Kontaktai – Streameriai.Lt",
  alternates: { canonical: "/kontaktai" },
  description: "Parašykite Streameriai.Lt administratoriui: kanalo pridėjimas, pašalinimas, VIP ar klaidos pranešimas.",
  robots: { index: false, follow: true }, // kad paieškoje pirmas rodytųsi pagrindinis puslapis
};
export const dynamic = "force-dynamic";

const LOGIN = [
  ["/api/auth/twitch", "Twitch", "bg-[#9146FF] text-white"],
  ["/api/auth/kick", "Kick", "bg-[#53FC18] text-black"],
  ["/api/auth/google", "YouTube (Google)", "bg-[#FF0000] text-white"],
] as const;

export default async function Kontaktai({ searchParams }: { searchParams: Promise<{ tema?: string }> }) {
  const { tema } = await searchParams;
  const user = await currentUser().catch(() => null);
  return (
    <MotionRoot>
    <main className="min-h-screen text-slate-100">
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
        <a href="/" className="glass-input inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-indigo-300 hover:text-white transition-colors">← Grįžti į Streameriai.Lt</a>
        <Reveal>
          <h1 className="text-3xl font-extrabold text-white mt-6 mb-2">Kontaktai</h1>
          <p className="text-sm text-slate-400 mb-8">Turite klausimą, norite pridėti ar pašalinti kanalą, įsigyti VIP vietą ar pranešti apie klaidą? Parašykite mums ir atsakysime kuo greičiau.</p>
        </Reveal>
        {user ? (
          <>
            <ContactForm name={user.displayName} initialCategory={tema} />
            <MyMessages />
          </>
        ) : (
          <Reveal delay={0.1} className="glass-panel rounded-2xl p-5">
            <p className="text-sm text-slate-300 mb-1">Kad apsaugotume nuo šlamšto, žinutes gali rašyti tik prisijungę vartotojai.</p>
            <p className="text-xs text-slate-500 mb-4">Prisijunkite su savo platforma, tada grįžkite į šį puslapį.</p>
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
