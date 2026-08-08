import { NextResponse } from "next/server";
import { getDispatchSession, getDriverSession } from "@/lib/auth";
import { getOrder, assignDriverToOrder, confirmPickup, confirmDelivery } from "@/lib/data";

export async function PATCH(request, { params }) {
  const dispatch = getDispatchSession();
  const driver = getDriverSession();
  if (!dispatch && !driver) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const { id } = params;
  const body = await request.json().catch(() => ({}));

  try {
    if (body.action === "assign") {
      if (!dispatch) return NextResponse.json({ error: "Only dispatch can assign drivers." }, { status: 403 });
      if (!body.driverId) return NextResponse.json({ error: "driverId is required." }, { status: 400 });
      const order = await assignDriverToOrder(id, body.driverId);
      return NextResponse.json({ order });
    }

    if (body.action === "confirm-pickup" || body.action === "confirm-delivery") {
      // Dispatch can confirm on a driver's behalf (e.g. phone call); drivers
      // can only confirm their own order.
      let driverId = driver?.driverId;
      if (dispatch && !driverId) {
        const existing = await getOrder(id);
        driverId = existing.driver_id;
      }
      if (!driverId) return NextResponse.json({ error: "This order has no driver assigned." }, { status: 400 });

      const order =
        body.action === "confirm-pickup" ? await confirmPickup(id, driverId) : await confirmDelivery(id, driverId);
      return NextResponse.json({ order });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
