import { NextResponse } from "next/server";
import { listDriversPublic } from "@/lib/data";

// Intentionally unauthenticated: this only returns driver names (no phone
// numbers, no PINs) so the driver login screen can show a name picker.
export async function GET() {
  try {
    const drivers = await listDriversPublic();
    return NextResponse.json({ drivers });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
