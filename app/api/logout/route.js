import { NextResponse } from "next/server";
import { clearDispatchSession, clearDriverSession } from "@/lib/auth";

export async function POST() {
  clearDispatchSession();
  clearDriverSession();
  return NextResponse.json({ ok: true });
}
