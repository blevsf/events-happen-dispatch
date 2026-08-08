"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, OrderMap, fmtMoney } from "@/app/components/shared";

export default function DriverApp({ driver, initialOrders, companies }) {
  const router = useRouter();
  const [orders, setOrders] = useState(initialOrders);
  const [toastMsg, setToastMsg] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const t = setInterval(() => {
      fetch("/api/orders").then((r) => r.ok && r.json()).then((d) => d && setOrders(d.orders));
    }, 12000);
    return () => clearInterval(t);
  }, []);

  function toast(msg) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2400);
  }

  function companyName(id) {
    return companies.find((c) => c.id === id)?.name || "—";
  }

  async function act(orderId, action, successMsg) {
    setBusyId(orderId);
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const body = await res.json();
    setBusyId(null);
    if (!res.ok) { toast(body.error || "Something went wrong."); return; }
    setOrders((prev) => prev.map((o) => (String(o.id) === String(orderId) ? body.order : o)));
    toast(successMsg);
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const active = orders
    .filter((o) => o.status === "assigned" || o.status === "en_route")
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const delivered = orders.filter((o) => o.status === "delivered").slice(0, 5);

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", padding: "20px 16px 60px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 18 }}>Hi, {driver.name.split(" ")[0]}</div>
          <div style={{ fontSize: 12.5, color: "var(--muted)" }}>Your deliveries</div>
        </div>
        <button className="btn btn-sm" onClick={logout}>Sign out</button>
      </div>

      {active.length === 0 && (
        <div className="card"><div className="empty">No orders assigned to you right now.</div></div>
      )}

      {active.map((o) => (
        <div className="card" key={o.id} style={{ marginBottom: 14 }}>
          <div className="card-head">
            Order #{o.id} — {companyName(o.company_id)}
            <Badge status={o.status} />
          </div>
          <div style={{ padding: 16 }}>
            <div className="kv-grid" style={{ marginBottom: 12 }}>
              <div><div className="k">Amount</div><div className="v">{fmtMoney(o.amount)}</div></div>
              <div><div className="k">Requested</div><div className="v">{o.requested_time}</div></div>
              <div style={{ gridColumn: "1/-1" }}><div className="k">Details</div><div className="v" style={{ fontWeight: 500 }}>{o.description}</div></div>
              <div style={{ gridColumn: "1/-1" }}><div className="k">Pickup</div><div className="v" style={{ fontWeight: 500 }}>{o.pickup_address}</div></div>
              <div style={{ gridColumn: "1/-1" }}><div className="k">Delivery</div><div className="v" style={{ fontWeight: 500 }}>{o.delivery_address}</div></div>
            </div>

            {o.status === "en_route" && <OrderMap order={o} />}

            <div style={{ marginTop: 14 }}>
              {o.status === "assigned" && (
                <button className="btn btn-primary btn-block" disabled={busyId === o.id} onClick={() => act(o.id, "confirm-pickup", `Order #${o.id} picked up — GPS tracking started`)}>
                  {busyId === o.id ? "Confirming…" : "Confirm pickup"}
                </button>
              )}
              {o.status === "en_route" && (
                <button className="btn btn-primary btn-block" disabled={busyId === o.id} onClick={() => act(o.id, "confirm-delivery", `Order #${o.id} delivered ✓`)}>
                  {busyId === o.id ? "Confirming…" : "Confirm delivery"}
                </button>
              )}
            </div>
          </div>
        </div>
      ))}

      {delivered.length > 0 && (
        <div className="card">
          <div className="card-head">Recently delivered</div>
          <table>
            <thead><tr><th>Order</th><th>Company</th><th>Amount</th></tr></thead>
            <tbody>
              {delivered.map((o) => (
                <tr key={o.id}>
                  <td>#{o.id}</td>
                  <td>{companyName(o.company_id)}</td>
                  <td className="num">{fmtMoney(o.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className={`toast ${toastMsg ? "show" : ""}`}>{toastMsg}</div>
    </div>
  );
}
