import crypto from "crypto";
import { cookies } from "next/headers";

const DISPATCH_COOKIE = "eh_dispatch";
const DRIVER_COOKIE = "eh_driver";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("Missing AUTH_SECRET environment variable. See .env.example / SETUP.md.");
  return s;
}

function sign(payload) {
  const json = JSON.stringify(payload);
  const body = Buffer.from(json, "utf8").toString("base64url");
  const mac = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}

function verify(token) {
  if (!token || !token.includes(".")) return null;
  const [body, mac] = token.split(".");
  const expected = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

/* ---------------- Dispatcher (admin) session ---------------- */

export function setDispatchSession() {
  const token = sign({ role: "dispatch", iat: Date.now() });
  cookies().set(DISPATCH_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export function clearDispatchSession() {
  cookies().set(DISPATCH_COOKIE, "", { path: "/", maxAge: 0 });
}

export function getDispatchSession() {
  const token = cookies().get(DISPATCH_COOKIE)?.value;
  const payload = verify(token);
  return payload && payload.role === "dispatch" ? payload : null;
}

/* ---------------- Driver session ---------------- */

export function setDriverSession(driverId) {
  const token = sign({ role: "driver", driverId, iat: Date.now() });
  cookies().set(DRIVER_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export function clearDriverSession() {
  cookies().set(DRIVER_COOKIE, "", { path: "/", maxAge: 0 });
}

export function getDriverSession() {
  const token = cookies().get(DRIVER_COOKIE)?.value;
  const payload = verify(token);
  return payload && payload.role === "driver" ? payload : null;
}
