import { NextResponse } from "next/server";
import { getDispatchSession } from "@/lib/auth";
import { listDrivers, createDriver } from "@/lib/data";

export async function GET() {
  if (!getDispatchSession()) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  try {
    const drivers = await listDrivers();
    return NextResponse.json({ drivers });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  if (!getDispatchSession()) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  if (!body.name) return NextResponse.json({ error: "Driver name is required." }, { status: 400 });
  if (!body.pin || String(body.pin).length < 4) {
    return NextResponse.json({ error: "PIN must be at least 4 digits." }, { status: 400 });
  }
  try {
    const driver = await createDriver(body);
    return NextResponse.json({ driver });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
