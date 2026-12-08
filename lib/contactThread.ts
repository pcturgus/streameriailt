export type ThreadMsg = { fromAdmin: boolean; body: string; at: Date };

type Src = {
  body: string; createdAt: Date; reply: string | null; repliedAt: Date | null;
  entries: { fromAdmin: boolean; body: string; createdAt: Date }[];
};

/** Visas pokalbis chronologine tvarka: vartotojo žinutė, pirmas atsakymas, tolesnės žinutės. */
export function buildThread(m: Src): ThreadMsg[] {
  const out: ThreadMsg[] = [{ fromAdmin: false, body: m.body, at: m.createdAt }];
  if (m.reply) out.push({ fromAdmin: true, body: m.reply, at: m.repliedAt ?? m.createdAt });
  for (const e of m.entries) out.push({ fromAdmin: e.fromAdmin, body: e.body, at: e.createdAt });
  return out;
}

/** Ar vartotojas dar nematė paskutinio administratoriaus atsakymo. */
export function isUnseen(m: { lastAdminAt: Date | null; repliedAt: Date | null; replySeenAt: Date | null }): boolean {
  const la = m.lastAdminAt ?? m.repliedAt;
  if (!la) return false;
  return !m.replySeenAt || m.replySeenAt < la;
}
