import { NextResponse } from "next/server";

// Kanalų pridėjimas per formą išjungtas: kanalą galima užregistruoti tik prisijungus su savo paskyra (Twitch, Kick, Google/YouTube).
export async function POST() {
  return NextResponse.json({ error: "Kanalą galima užregistruoti tik prisijungus su savo paskyra." }, { status: 403 });
}
