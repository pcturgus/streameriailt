import type { Metadata } from "next";
import { Reveal } from "@/components/ui/reveal";
import { MotionRoot } from "@/components/ui/motion";

export const metadata: Metadata = {
  title: "Privatumo politika – Streameriai.Lt",
  alternates: { canonical: "/privatumas" },
  description: "Kaip Streameriai.Lt renka, naudoja ir saugo jūsų duomenis.",
};

function H({ children }: { children: React.ReactNode }) {
  return <Reveal><h2 className="text-lg font-semibold text-white mt-10 mb-3 flex items-center gap-2.5"><span aria-hidden="true" className="h-4 w-1 rounded-full bg-gradient-to-b from-indigo-400 to-violet-500" />{children}</h2></Reveal>;
}
function P({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-slate-300 leading-relaxed mb-3">{children}</p>;
}
function L({ children }: { children: React.ReactNode }) {
  return <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-300 leading-relaxed mb-3">{children}</ul>;
}

export default function Privatumas() {
  return (
    <MotionRoot>
    <main className="min-h-screen text-slate-100">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <a href="/" className="glass-input inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-indigo-300 hover:text-white transition-colors">← Grįžti į Streameriai.Lt</a>
        <div className="glass-panel mt-6 rounded-2xl px-5 py-6 sm:px-8 sm:py-8">
        <Reveal>
          <h1 className="text-3xl font-extrabold text-white mb-2">Privatumo politika</h1>
          <p className="text-xs text-slate-500 mb-2">Paskutinį kartą atnaujinta: 2026 m. gruodžio 8 d.</p>
        </Reveal>

        <H>1. Kas mes esame</H>
        <P>
          Streameriai.Lt (toliau – „svetainė“) yra Lietuvos turinio kūrėjų katalogas, kuriame rodomos gyvos Twitch, Kick ir
          YouTube transliacijos, kanalų reitingas ir klipai. Duomenų valdytojas yra Streameriai.Lt administratorius. Susisiekti galite per{" "}
          <a href="/kontaktai" className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2">kontaktų formą</a>.
        </P>

        <H>2. Kokius duomenis renkame</H>
        <P><strong className="text-slate-100">Kai prisijungiate per Twitch, Kick arba Google (YouTube):</strong></P>
        <L>
          <li>jūsų paskyros identifikatorių tame tinkle, rodomą vardą ir profilio nuotrauką;</li>
          <li>jūsų kanalo duomenis: pavadinimą, nuorodą ir (YouTube atveju) prenumeratorių skaičių;</li>
          <li>žinutes, kurias patys parašote kontaktų formoje, kartu su jūsų rodomu vardu ir paskyra, iš kurios rašote.</li>
        </L>
        <P>Mes neprašome ir nesaugome jūsų slaptažodžių. Prisijungimo metu neprašome jūsų el. pašto adreso.</P>
        <P><strong className="text-slate-100">Kai pateikiate kanalo paraišką:</strong> kanalo pavadinimą, platformą ir nuorodą.</P>
        <P>
          <strong className="text-slate-100">Viešai prieinami duomenys:</strong> kanalų transliacijų informaciją (pavadinimą, kategoriją,
          žiūrovų skaičių, miniatiūrą), klipus ir statistiką gauname iš oficialių Twitch, YouTube ir Kick API ir rodome katalogo bei reitingo
          tikslais.
        </P>

        <H>3. Kam naudojame ir kokiu pagrindu</H>
        <L>
          <li>jūsų tapatybei patvirtinti ir kanalui susieti su jūsų paskyra (sutarties vykdymas / sutikimas);</li>
          <li>katalogui, reitingui ir klipų skilčiai rodyti (teisėtas interesas pateikti viešą kūrėjų informaciją);</li>
          <li>paraiškoms peržiūrėti ir svetainės saugumui užtikrinti (teisėtas interesas).</li>
        </L>

        <H>4. Google (YouTube) duomenys</H>
        <P>
          Jei prisijungiate su Google, prašome tik skaitymo prieigos prie jūsų YouTube kanalo duomenų (leidimas „youtube.readonly“). Šį leidimą
          naudojame vienintelei paskirčiai: nustatyti, kuriam YouTube kanalui jūs priklausote, ir parodyti jo pavadinimą bei prenumeratorių
          skaičių. Šių duomenų nenaudojame reklamai, neperduodame ir neparduodame trečiosioms šalims.
        </P>
        <P>
          Streameriai.Lt&nbsp;naudojimas ir perdavimas bet kuriai kitai programai informacijos, gautos iš Google API, atitiks{" "}
          <a className="text-indigo-400 underline" href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a>,
          įskaitant „Limited Use“ reikalavimus. (Streameriai.Lt’s use and transfer to any other app of information received from Google APIs
          will adhere to the Google API Services User Data Policy, including the Limited Use requirements.)
        </P>

        <H>5. Slapukai</H>
        <P>
          Naudojame tik būtinus slapukus: sesijos slapuką (kad liktumėte prisijungę) ir trumpalaikį slapuką prisijungimo proceso metu. Analitikos ar
          reklamos slapukų nenaudojame.
        </P>

        <H>6. Kam perduodame duomenis</H>
        <P>
          Duomenis tvarko tik mūsų paslaugų teikėjai: Vercel (svetainės talpinimas), Neon (duomenų bazė) ir GitHub (kodo saugykla bei automatinės
          užduotys, kurios atnaujina transliacijas, klipus ir reitingą). Apie naujas paraiškas ir kontaktų formos žinutes (pirmuosius simbolius) pranešame
          privačiame Discord kanale, prie kurio prieigą turi tik administratorius. Prisijungimui ir viešiems duomenims naudojame Twitch, Google (YouTube)
          ir Kick API; jų pačių privatumo taisyklės galioja jų paslaugoms. Atidarius svetainę, jūsų naršyklė gali tiesiogiai kreiptis į Google Fonts
          (šriftui) ir į Twitch bei Kick serverius (miniatiūroms ir avatarams), todėl jie mato jūsų IP adresą. Duomenų neparduodame ir reklamai neperduodame.
        </P>

        <H>7. Kiek laiko saugome</H>
        <P>
          Paskyros ir kanalo duomenis saugome tol, kol turite paskyrą svetainėje. Paprašius, juos ištrinsime. Transliacijų ir statistikos duomenys
          saugomi reitingui skaičiuoti, o klipai – ne ilgiau kaip 7 dienas. Kontaktų formos žinutes saugome, kol išsprendžiame jūsų klausimą, ir ištriname paprašius.
        </P>

        <H>8. Jūsų teisės</H>
        <P>
          Turite teisę susipažinti su savo duomenimis, juos ištaisyti, ištrinti, apriboti tvarkymą, perkelti duomenis ir nesutikti su tvarkymu.
          Norėdami pasinaudoti teisėmis, parašykite per{" "}
          <a href="/kontaktai" className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2">kontaktų formą</a>. Jei manote, kad jūsų teisės pažeistos, turite teisę pateikti skundą Valstybinei
          duomenų apsaugos inspekcijai (vdai.lrv.lt).
        </P>

        <H>9. Kontaktai</H>
        <P>
          Streameriai.Lt administratorius. Rašykite per{" "}
          <a href="/kontaktai" className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2">kontaktų formą</a>.
        </P>
        </div>
      </div>
    </main>
    </MotionRoot>
  );
}
