import { NextResponse } from "next/server";
import { setDriverSession } from "@/lib/auth";
import { verifyDriverPin } from "@/lib/data";

export async function POST(request) {
  const { driverId, pin } = await request.json().catch(() => ({}));
  if (!driverId || !pin) {
    return NextResponse.json({ error: "Pick your name and enter your PIN." }, { status: 400 });
  }

  const ok = await verifyDriverPin(driverId, pin);
  if (!ok) {
    return NextResponse.json({ error: "Wrong PIN. Try again." }, { status: 401 });
  }

  setDriverSession(driverId);
  return NextResponse.json({ ok: true });
}
