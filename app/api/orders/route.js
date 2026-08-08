import { NextResponse } from "next/server";
import { getDispatchSession, getDriverSession } from "@/lib/auth";
import { listOrders, createOrder } from "@/lib/data";

export async function GET() {
  const dispatch = getDispatchSession();
  const driver = getDriverSession();
  if (!dispatch && !driver) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  try {
    const orders = await listOrders(driver ? { driverId: driver.driverId } : {});
    return NextResponse.json({ orders });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  if (!getDispatchSession()) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  if (!body.companyId || !body.pickup || !body.delivery) {
    return NextResponse.json({ error: "Company, pickup, and delivery address are required." }, { status: 400 });
  }
  try {
    const order = await createOrder(body);
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
