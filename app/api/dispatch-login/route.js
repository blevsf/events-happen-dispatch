import { NextResponse } from "next/server";
import { setDispatchSession } from "@/lib/auth";

export async function POST(request) {
  const { password } = await request.json().catch(() => ({}));
  const expected = process.env.DISPATCH_PASSWORD;

  if (!expected) {
    return NextResponse.json(
      { error: "Server is missing DISPATCH_PASSWORD. See SETUP.md." },
      { status: 500 }
    );
  }
  if (password !== expected) {
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }

  setDispatchSession();
  return NextResponse.json({ ok: true });
}
