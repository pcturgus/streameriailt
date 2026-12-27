import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import HomeClient from "./HomeClient";

// Pagrindinis puslapis: serverio dalis tiekia paieškos sistemoms matomą tekstą ir nuorodas į kanalus
export const revalidate = 300;

const BASE = "https://streameriai.lt";
const TITLE = "Streameriai.Lt – Lietuvos streameriai: gyvos transliacijos, klipai ir reitingas";
const DESC = "Kas dabar transliuoja Lietuvoje? Gyvos Twitch, Kick ir YouTube transliacijos, populiariausi savaitės klipai ir TOP lietuvių streamerių reitingas vienoje vietoje.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESC,
  keywords: ["Lietuvos streameriai", "lietuviai streameriai", "Twitch Lietuva", "Kick Lietuva", "YouTube transliacijos", "streamerių reitingas", "transliacijos gyvai", "Twitch klipai"],
  alternates: { canonical: "/" },
  openGraph: { title: TITLE, description: DESC, url: "/", locale: "lt_LT", type: "website", siteName: "Streameriai.Lt" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC },
};

const PLAT: Record<string, string> = { TWITCH: "Twitch", KICK: "Kick", YOUTUBE: "YouTube" };

const FAQ: [string, string][] = [
  ["Kas yra Streameriai.Lt?", "Tai Lietuvos turinio kūrėjų katalogas: čia matote, kurie lietuviški Twitch, Kick ir YouTube kanalai transliuoja dabar, kokie klipai šią savaitę populiariausi ir kurie kanalai užima aukščiausias reitingo vietas."],
  ["Kaip sužinoti, kas dabar transliuoja Lietuvoje?", "Pagrindinio puslapio skiltyje „Tiesioginės transliacijos“ rodomi tik šiuo metu gyvi kanalai. Sąrašas atsinaujina automatiškai, o paspaudus transliaciją atsidaro pati platforma."],
  ["Kaip skaičiuojamas streamerių reitingas?", "Reitingas remiasi pastarųjų 30 dienų žiūrovų skaičiumi, transliacijų valandomis ir transliacijų nuoseklumu. Į jį automatiškai patenka visi, kas transliavo per pastarąsias 30 dienų, visose platformose kartu. Duomenys imami iš oficialių Twitch, Kick ir YouTube šaltinių."],
  ["Kaip pridėti savo kanalą?", "Prisijunkite su Twitch, Kick ar Google paskyra, ir jūsų kanalas bus pateiktas peržiūrai. Kilus klausimų, parašykite per puslapį Kontaktai."],
];

// Tie patys kanalai ir ta pati tvarka kaip pagrindinio puslapio TOP reitinge (30 dienų)
async function topChannels() {
  try {
    const rows = await prisma.ranking.findMany({
      where: { period: "30d", channel: { status: "APPROVED" } },
      orderBy: { rank: "asc" },
      take: 16,
      select: { channel: { select: { id: true, displayName: true, platform: true } } },
    });
    return rows.map((r) => r.channel);
  } catch {
    return [];
  }
}

export default async function Page() {
  const channels = await topChannels();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      ...(channels.length
        ? [{ "@type": "ItemList", name: "TOP Lietuvos streameriai pagal reitingą", itemListElement: channels.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.displayName, url: `${BASE}/k/${c.id}` })) }]
        : []),
    ],
  };

  const seo = (
    <section aria-labelledby="apie" className="relative z-10 px-4 sm:px-6 lg:px-8 py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="max-w-7xl mx-auto grid gap-10 lg:grid-cols-2">
        <div>
          <h2 id="apie" className="text-xl font-bold text-white mb-3">Apie Streameriai.Lt</h2>
          <p className="text-sm leading-relaxed text-slate-400">
            Streameriai.Lt renka vienoje vietoje Lietuvos streamerius iš Twitch, Kick ir YouTube. Matote, kas transliuoja gyvai, kokie klipai šią savaitę surinko daugiausia peržiūrų ir kurie kanalai šiuo metu pirmauja reitinge. Taip lengviau atrasti naujus lietuviškus kanalus ir nepraleisti mėgstamų kūrėjų transliacijų.
          </p>
          {channels.length > 0 && (
            <>
              <h3 className="mt-6 mb-2 text-sm font-semibold text-slate-300">TOP Lietuvos streameriai pagal reitingą</h3>
              <ul className="flex flex-wrap gap-2">
                {channels.map((c) => (
                  <li key={c.id}>
                    <a href={`/k/${c.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-1.5 text-xs text-slate-300 transition-colors hover:border-indigo-500/60 hover:text-white">
                      {c.displayName}<span className="text-[10px] text-slate-500">{PLAT[c.platform] ?? c.platform}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div>
          <h2 className="text-xl font-bold text-white mb-3">Dažniausi klausimai</h2>
          <dl className="space-y-4">
            {FAQ.map(([q, a]) => (
              <div key={q}>
                <dt className="text-sm font-semibold text-slate-200">{q}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-slate-400">{a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );

  return <HomeClient seo={seo} />;
}
