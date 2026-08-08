import { NextResponse } from "next/server";
import { getDispatchSession } from "@/lib/auth";
import { listCompanies, createCompany } from "@/lib/data";

export async function GET() {
  if (!getDispatchSession()) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  try {
    const companies = await listCompanies();
    return NextResponse.json({ companies });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  if (!getDispatchSession()) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  if (!body.name) return NextResponse.json({ error: "Company name is required." }, { status: 400 });
  try {
    const company = await createCompany(body);
    return NextResponse.json({ company });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
