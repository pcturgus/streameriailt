"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

// Mėgstami streameriai saugomi tik lankytojo naršyklėje (localStorage), todėl duomenų bazė nenaudojama.
// Raktas – tas pats „tapatybės“ raktas, pagal kurį kortelėse sujungiamos kelios to paties žmogaus platformos.

const KEY = "sl_favs";
const EVT = "sl-favs";
const MAX = 200;

function read(): string[] {
  try {
    const j: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(j) ? j.filter((x): x is string => typeof x === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function useFavs() {
  const [keys, setKeys] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setKeys(read());
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggle = useCallback((k: string) => {
    const cur = read();
    const next = cur.includes(k) ? cur.filter((x) => x !== k) : [k, ...cur].slice(0, MAX);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* naršyklė neleidžia saugoti */ }
    setKeys(next);
    window.dispatchEvent(new Event(EVT));
  }, []);

  const set = useMemo(() => new Set(keys), [keys]);
  const has = useCallback((k: string) => set.has(k), [set]);
  return { set, has, toggle };
}
