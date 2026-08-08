import bcrypt from "bcryptjs";
import { supabaseAdmin } from "./supabaseAdmin";

const CAT = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#4a3aa7", "#e34948"];

export function nextDriverColor(index) {
  return CAT[index % CAT.length];
}

/* ---------------- Companies ---------------- */

export async function listCompanies() {
  const { data, error } = await supabaseAdmin()
    .from("companies")
    .select("*")
    .order("name", { ascending: true });
  if (error) throw error;
  return data;
}

export async function createCompany({ name, contact, phone }) {
  const { data, error } = await supabaseAdmin()
    .from("companies")
    .insert({ name, contact, phone })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/* ---------------- Drivers ---------------- */

export async function listDrivers() {
  const { data, error } = await supabaseAdmin()
    .from("drivers")
    .select("id, name, phone, status, color, created_at")
    .order("name", { ascending: true });
  if (error) throw error;
  return data;
}

export async function getDriver(id) {
  const { data, error } = await supabaseAdmin()
    .from("drivers")
    .select("id, name, phone, status, color")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data;
}

// Used only for the driver login screen's name picker - never includes pin_hash.
export async function listDriversPublic() {
  const { data, error } = await supabaseAdmin()
    .from("drivers")
    .select("id, name")
    .order("name", { ascending: true });
  if (error) throw error;
  return data;
}

export async function createDriver({ name, phone, pin, colorIndex }) {
  const pin_hash = bcrypt.hashSync(String(pin), 10);
  const { data, error } = await supabaseAdmin()
    .from("drivers")
    .insert({ name, phone, pin_hash, color: nextDriverColor(colorIndex || 0) })
    .select("id, name, phone, status, color, created_at")
    .single();
  if (error) throw error;
  return data;
}

export async function verifyDriverPin(driverId, pin) {
  const { data, error } = await supabaseAdmin()
    .from("drivers")
    .select("id, pin_hash")
    .eq("id", driverId)
    .single();
  if (error || !data) return false;
  return bcrypt.compareSync(String(pin), data.pin_hash);
}

async function setDriverStatus(driverId, status) {
  const { error } = await supabaseAdmin().from("drivers").update({ status }).eq("id", driverId);
  if (error) throw error;
}

/* ---------------- Orders ---------------- */

const ORDER_COLUMNS =
  "id, company_id, driver_id, description, amount, pickup_address, delivery_address, requested_time, status, progress, created_at, picked_up_at, delivered_at";

// Simulated GPS: once a driver confirms pickup we don't need to keep writing
// to the database every few seconds. Instead we derive a progress percentage
// from how long it's been since pickup, so it moves forward on every page
// load/refresh without any background job.
export function displayProgress(order) {
  if (order.status === "delivered") return 100;
  if (order.status !== "en_route" || !order.picked_up_at) return 0;
  const minutesSince = (Date.now() - new Date(order.picked_up_at).getTime()) / 60000;
  const pct = 4 + (minutesSince / 18) * 92; // reaches ~96% after ~18 minutes en route
  return Math.max(4, Math.min(96, Math.round(pct)));
}

export async function listOrders({ driverId } = {}) {
  let query = supabaseAdmin().from("orders").select(ORDER_COLUMNS).order("created_at", { ascending: false });
  if (driverId) query = query.eq("driver_id", driverId);
  const { data, error } = await query;
  if (error) throw error;
  return data.map((o) => ({ ...o, progress: displayProgress(o) }));
}

export async function getOrder(id) {
  const { data, error } = await supabaseAdmin().from("orders").select(ORDER_COLUMNS).eq("id", id).single();
  if (error) throw error;
  return { ...data, progress: displayProgress(data) };
}

export async function createOrder({ companyId, driverId, description, amount, pickup, delivery, requestedTime }) {
  const status = driverId ? "assigned" : "pending";
  const { data, error } = await supabaseAdmin()
    .from("orders")
    .insert({
      company_id: companyId,
      driver_id: driverId || null,
      description: description || "Catering order",
      amount: amount || 0,
      pickup_address: pickup,
      delivery_address: delivery,
      requested_time: requestedTime || "Not specified",
      status,
    })
    .select(ORDER_COLUMNS)
    .single();
  if (error) throw error;
  if (driverId) await setDriverStatus(driverId, "on_delivery");
  return { ...data, progress: displayProgress(data) };
}

export async function assignDriverToOrder(orderId, driverId) {
  const { data, error } = await supabaseAdmin()
    .from("orders")
    .update({ driver_id: driverId, status: "assigned" })
    .eq("id", orderId)
    .select(ORDER_COLUMNS)
    .single();
  if (error) throw error;
  await setDriverStatus(driverId, "on_delivery");
  return { ...data, progress: displayProgress(data) };
}

export async function confirmPickup(orderId, driverId) {
  const existing = await getOrder(orderId);
  if (existing.driver_id !== driverId) throw new Error("This order is not assigned to you.");
  if (existing.status !== "assigned") throw new Error("Order is not waiting for pickup.");

  const { data, error } = await supabaseAdmin()
    .from("orders")
    .update({ status: "en_route", picked_up_at: new Date().toISOString(), progress: 4 })
    .eq("id", orderId)
    .select(ORDER_COLUMNS)
    .single();
  if (error) throw error;
  return { ...data, progress: displayProgress(data) };
}

export async function confirmDelivery(orderId, driverId) {
  const existing = await getOrder(orderId);
  if (existing.driver_id !== driverId) throw new Error("This order is not assigned to you.");
  if (existing.status !== "en_route") throw new Error("Order is not en route.");

  const { data, error } = await supabaseAdmin()
    .from("orders")
    .update({ status: "delivered", delivered_at: new Date().toISOString(), progress: 100 })
    .eq("id", orderId)
    .select(ORDER_COLUMNS)
    .single();
  if (error) throw error;

  // free up the driver if they have no other active order
  const { data: stillActive } = await supabaseAdmin()
    .from("orders")
    .select("id")
    .eq("driver_id", driverId)
    .in("status", ["assigned", "en_route"])
    .limit(1);
  await setDriverStatus(driverId, stillActive && stillActive.length ? "on_delivery" : "available");

  return { ...data, progress: displayProgress(data) };
}
