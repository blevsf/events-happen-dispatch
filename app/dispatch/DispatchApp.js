"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const STATUS_META = {
  pending: { label: "Pending", color: "var(--status-warning)", icon: "●" },
  assigned: { label: "Assigned", color: "#2a78d6", icon: "●" },
  en_route: { label: "En route", color: "var(--status-serious)", icon: "▲" },
  delivered: { label: "Delivered", color: "var(--status-good)", icon: "✓" },
};

function fmtMoney(n) {
  return "$" + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function initials(name) {
  return (name || "?").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}
function Badge({ status }) {
  const m = STATUS_META[status] || { label: status, color: "var(--muted)", icon: "" };
  return (
    <span className="badge" style={{ "--b": m.color }}>
      <span className="dot" />
      <span>{m.icon} {m.label}</span>
    </span>
  );
}
// Deterministic pseudo-random schematic map coordinates, derived from the
// order id so they stay stable across re-renders without storing them.
function mapCoords(id) {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 100000;
  const rand = (seed, min, max) => min + ((seed % 1000) / 1000) * (max - min);
  return {
    px: rand(h, 12, 22),
    py: rand(h * 7, 70, 85),
    dx: rand(h * 13, 78, 92),
    dy: rand(h * 19, 12, 32),
  };
}

export default function DispatchApp({ initialCompanies, initialDrivers, initialOrders }) {
  const router = useRouter();
  const [companies, setCompanies] = useState(initialCompanies);
  const [drivers, setDrivers] = useState(initialDrivers);
  const [orders, setOrders] = useState(initialOrders);
  const [view, setView] = useState("dashboard");
  const [orderFilter, setOrderFilter] = useState("all");
  const [modalOrderId, setModalOrderId] = useState(null);
  const [toastMsg, setToastMsg] = useState("");
  const [showAddDriver, setShowAddDriver] = useState(false);
  const [showAddCompany, setShowAddCompany] = useState(false);
  const toastTimer = useRef(null);

  function toast(msg) {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(""), 2400);
  }

  async function refreshAll() {
    const [cRes, dRes, oRes] = await Promise.all([
      fetch("/api/companies"),
      fetch("/api/drivers"),
      fetch("/api/orders"),
    ]);
    if (cRes.ok) setCompanies((await cRes.json()).companies);
    if (dRes.ok) setDrivers((await dRes.json()).drivers);
    if (oRes.ok) setOrders((await oRes.json()).orders);
  }

  // Poll periodically so the dashboard reflects driver actions without a manual reload.
  useEffect(() => {
    const t = setInterval(() => {
      fetch("/api/orders").then((r) => r.ok && r.json()).then((d) => d && setOrders(d.orders));
      fetch("/api/drivers").then((r) => r.ok && r.json()).then((d) => d && setDrivers(d.drivers));
    }, 15000);
    return () => clearInterval(t);
  }, []);

  const companyById = (id) => companies.find((c) => c.id === id);
  const driverById = (id) => drivers.find((d) => d.id === id);
  const orderById = (id) => orders.find((o) => String(o.id) === String(id));

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  /* ---------------- Mutations ---------------- */

  async function submitNewOrder(form) {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const body = await res.json();
    if (!res.ok) { toast(body.error || "Could not create order."); return; }
    setOrders((prev) => [body.order, ...prev]);
    if (form.driverId) setDrivers((prev) => prev.map((d) => (d.id === form.driverId ? { ...d, status: "on_delivery" } : d)));
    toast(`Order #${body.order.id} created`);
    setView("orders");
  }

  async function assignDriver(orderId, driverId) {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "assign", driverId }),
    });
    const body = await res.json();
    if (!res.ok) { toast(body.error || "Could not assign driver."); return; }
    setOrders((prev) => prev.map((o) => (String(o.id) === String(orderId) ? body.order : o)));
    setDrivers((prev) => prev.map((d) => (d.id === driverId ? { ...d, status: "on_delivery" } : d)));
    toast(`${driverById(driverId)?.name || "Driver"} assigned to order #${orderId}`);
  }

  async function confirmPickup(orderId) {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "confirm-pickup" }),
    });
    const body = await res.json();
    if (!res.ok) { toast(body.error || "Could not confirm pickup."); return; }
    setOrders((prev) => prev.map((o) => (String(o.id) === String(orderId) ? body.order : o)));
    toast(`Order #${orderId} picked up — GPS tracking started`);
  }

  async function confirmDelivery(orderId) {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "confirm-delivery" }),
    });
    const body = await res.json();
    if (!res.ok) { toast(body.error || "Could not confirm delivery."); return; }
    setOrders((prev) => prev.map((o) => (String(o.id) === String(orderId) ? body.order : o)));
    await refreshAll(); // driver status may have changed
    toast(`Order #${orderId} delivered ✓`);
  }

  async function addDriver(form) {
    const res = await fetch("/api/drivers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, colorIndex: drivers.length }),
    });
    const body = await res.json();
    if (!res.ok) { toast(body.error || "Could not add driver."); return; }
    setDrivers((prev) => [...prev, body.driver]);
    toast(`${body.driver.name} added`);
    setShowAddDriver(false);
  }

  async function addCompany(form) {
    const res = await fetch("/api/companies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const body = await res.json();
    if (!res.ok) { toast(body.error || "Could not add company."); return; }
    setCompanies((prev) => [...prev, body.company].sort((a, b) => a.name.localeCompare(b.name)));
    toast(`${body.company.name} added`);
    setShowAddCompany(false);
  }

  /* ---------------- Derived ---------------- */

  const stats = useMemo(() => {
    const total = orders.length;
    const totalValue = orders.reduce((s, o) => s + Number(o.amount), 0);
    const active = orders.filter((o) => o.status === "en_route").length;
    const available = drivers.filter((d) => d.status === "available").length;
    const pending = orders.filter((o) => o.status === "pending").length;
    return { total, totalValue, active, available, pending };
  }, [orders, drivers]);

  const recentOrders = useMemo(
    () => [...orders].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 5),
    [orders]
  );

  const filteredOrders = useMemo(
    () =>
      orders
        .filter((o) => orderFilter === "all" || o.status === orderFilter)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    [orders, orderFilter]
  );

  const modalOrder = modalOrderId ? orderById(modalOrderId) : null;

  return (
    <div className="app">
      <nav className="sidebar">
        <div className="brand">
          <div className="brand-mark">EH</div>
          <div>
            <div className="brand-name">Events Happen</div>
            <div className="brand-sub">Dispatch</div>
          </div>
        </div>
        {[
          ["dashboard", "▦", "Dashboard"],
          ["orders", "☰", "Orders"],
          ["new-order", "＋", "New Order"],
          ["drivers", "🚚", "Drivers"],
          ["companies", "🏢", "Companies"],
        ].map(([key, icon, label]) => (
          <button key={key} className={`nav-item ${view === key ? "active" : ""}`} onClick={() => setView(key)}>
            <span className="nav-icon">{icon}</span>
            <span className="lbl">{label}</span>
          </button>
        ))}
        <div className="sidebar-foot">
          Live data — every change saves for everyone.
          <div style={{ marginTop: 10 }}>
            <button className="btn btn-sm" onClick={logout}>Sign out</button>
          </div>
        </div>
      </nav>

      <main className="main">
        {view === "dashboard" && (
          <Dashboard stats={stats} recentOrders={recentOrders} companyById={companyById} driverById={driverById} openOrder={setModalOrderId} goNewOrder={() => setView("new-order")} />
        )}
        {view === "orders" && (
          <OrdersView
            orders={filteredOrders}
            filter={orderFilter}
            setFilter={setOrderFilter}
            companyById={companyById}
            driverById={driverById}
            openOrder={setModalOrderId}
            goNewOrder={() => setView("new-order")}
          />
        )}
        {view === "new-order" && (
          <NewOrderForm companies={companies} drivers={drivers} onSubmit={submitNewOrder} onCancel={() => setView("orders")} />
        )}
        {view === "drivers" && (
          <DriversView
            drivers={drivers}
            orders={orders}
            companyById={companyById}
            onAdd={() => setShowAddDriver(true)}
            onConfirmPickup={confirmPickup}
            onConfirmDelivery={confirmDelivery}
            openOrder={setModalOrderId}
          />
        )}
        {view === "companies" && (
          <CompaniesView companies={companies} orders={orders} onAdd={() => setShowAddCompany(true)} />
        )}
      </main>

      {modalOrder && (
        <OrderModal
          order={modalOrder}
          company={companyById(modalOrder.company_id)}
          driver={driverById(modalOrder.driver_id)}
          drivers={drivers}
          onClose={() => setModalOrderId(null)}
          onAssign={(driverId) => assignDriver(modalOrder.id, driverId)}
          onConfirmPickup={() => confirmPickup(modalOrder.id)}
          onConfirmDelivery={() => confirmDelivery(modalOrder.id)}
        />
      )}

      {showAddDriver && <AddDriverModal onSubmit={addDriver} onClose={() => setShowAddDriver(false)} />}
      {showAddCompany && <AddCompanyModal onSubmit={addCompany} onClose={() => setShowAddCompany(false)} />}

      <div className={`toast ${toastMsg ? "show" : ""}`}>{toastMsg}</div>
    </div>
  );
}

/* ==================== Sub-views ==================== */

function Dashboard({ stats, recentOrders, companyById, driverById, openOrder, goNewOrder }) {
  const today = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <div className="page-sub">{today}</div>
        </div>
        <button className="btn btn-primary" onClick={goNewOrder}>＋ New Order</button>
      </div>
      <div className="stat-grid">
        <div className="stat-tile"><div className="stat-label">Total orders</div><div className="stat-value num">{stats.total}</div><div className="stat-delta">{stats.pending} awaiting dispatch</div></div>
        <div className="stat-tile"><div className="stat-label">Total value</div><div className="stat-value num">{fmtMoney(stats.totalValue)}</div><div className="stat-delta">across all orders</div></div>
        <div className="stat-tile"><div className="stat-label">Active deliveries</div><div className="stat-value num">{stats.active}</div><div className="stat-delta">currently en route</div></div>
        <div className="stat-tile"><div className="stat-label">Available drivers</div><div className="stat-value num">{stats.available}</div></div>
      </div>
      <div className="card">
        <div className="card-head">Recent orders</div>
        <table>
          <thead><tr><th>Order</th><th>Company</th><th>Driver</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>
            {recentOrders.length === 0 && <tr><td colSpan={5} className="empty">No orders yet.</td></tr>}
            {recentOrders.map((o) => {
              const c = companyById(o.company_id), d = driverById(o.driver_id);
              return (
                <tr key={o.id} className="clickable" onClick={() => openOrder(o.id)}>
                  <td>#{o.id}</td>
                  <td>{c?.name}</td>
                  <td>{d ? d.name : <span style={{ color: "var(--muted)" }}>Unassigned</span>}</td>
                  <td className="num">{fmtMoney(o.amount)}</td>
                  <td><Badge status={o.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function OrdersView({ orders, filter, setFilter, companyById, driverById, openOrder, goNewOrder }) {
  const filters = ["all", "pending", "assigned", "en_route", "delivered"];
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Orders</h1>
          <div className="page-sub">Track every order from dispatch to delivery.</div>
        </div>
        <button className="btn btn-primary" onClick={goNewOrder}>＋ New Order</button>
      </div>
      <div className="card">
        <div className="filter-row">
          {filters.map((f) => (
            <button key={f} className={`chip ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)}>
              {f === "all" ? "All" : STATUS_META[f].label}
            </button>
          ))}
        </div>
        <table>
          <thead><tr><th>Order</th><th>Company</th><th>Driver</th><th>Amount</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {orders.length === 0 && <tr><td colSpan={6} className="empty">No orders match this filter.</td></tr>}
            {orders.map((o) => {
              const c = companyById(o.company_id), d = driverById(o.driver_id);
              return (
                <tr key={o.id} className="clickable" onClick={() => openOrder(o.id)}>
                  <td>#{o.id}</td>
                  <td>{c?.name}</td>
                  <td>{d ? d.name : <span style={{ color: "var(--muted)" }}>Unassigned</span>}</td>
                  <td className="num">{fmtMoney(o.amount)}</td>
                  <td><Badge status={o.status} /></td>
                  <td><button className="btn btn-sm" onClick={(e) => { e.stopPropagation(); openOrder(o.id); }}>View</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function NewOrderForm({ companies, drivers, onSubmit, onCancel }) {
  const [companyId, setCompanyId] = useState(companies[0]?.id || "");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [pickup, setPickup] = useState("");
  const [delivery, setDelivery] = useState("");
  const [requestedTime, setRequestedTime] = useState("");
  const [driverId, setDriverId] = useState("");
  const availableDrivers = drivers.filter((d) => d.status === "available");

  function submit(e) {
    e.preventDefault();
    onSubmit({ companyId, amount: parseFloat(amount || "0"), description, pickup, delivery, requestedTime, driverId: driverId || null });
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">New order</h1>
          <div className="page-sub">Create an order and optionally assign a driver right away.</div>
        </div>
      </div>
      <div className="card">
        <form onSubmit={submit}>
          <div className="form-grid">
            <div className="field">
              <label>Company</label>
              <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} required>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Dollar amount</label>
              <input type="number" step="0.01" min="0" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <div className="field span2">
              <label>Order details</label>
              <textarea placeholder="e.g. Full-service lunch buffet for 80 guests" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="field">
              <label>Pickup address</label>
              <input type="text" placeholder="Kitchen / commissary address" value={pickup} onChange={(e) => setPickup(e.target.value)} required />
            </div>
            <div className="field">
              <label>Delivery address</label>
              <input type="text" placeholder="Event / delivery address" value={delivery} onChange={(e) => setDelivery(e.target.value)} required />
            </div>
            <div className="field">
              <label>Requested time</label>
              <input type="text" placeholder="e.g. Today 4:30 PM" value={requestedTime} onChange={(e) => setRequestedTime(e.target.value)} />
            </div>
            <div className="field">
              <label>Assign driver now (optional)</label>
              <select value={driverId} onChange={(e) => setDriverId(e.target.value)}>
                <option value="">Leave unassigned</option>
                {availableDrivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">Create order</button>
            <button type="button" className="btn" onClick={onCancel}>Cancel</button>
          </div>
        </form>
      </div>
    </>
  );
}

function DriversView({ drivers, orders, companyById, onAdd, onConfirmPickup, onConfirmDelivery, openOrder }) {
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Drivers</h1>
          <div className="page-sub">Each driver signs in on their own phone at /driver.</div>
        </div>
        <button className="btn btn-primary" onClick={onAdd}>＋ Add driver</button>
      </div>
      <div className="driver-grid">
        {drivers.map((d) => {
          const activeOrder = orders.find((o) => o.driver_id === d.id && (o.status === "assigned" || o.status === "en_route"));
          const statusLabel = d.status === "available" ? "Available" : d.status === "on_delivery" ? "On delivery" : "Off duty";
          const statusColor = d.status === "available" ? "var(--status-good)" : d.status === "on_delivery" ? "var(--status-serious)" : "var(--muted)";
          return (
            <div className="driver-card" key={d.id}>
              <div className="driver-card-top">
                <div className="person">
                  <div className="avatar" style={{ "--c": d.color }}>{initials(d.name)}</div>
                  <div><div className="person-name">{d.name}</div><div className="person-sub">{d.phone}</div></div>
                </div>
                <span className="badge" style={{ "--b": statusColor }}><span className="dot" />{statusLabel}</span>
              </div>
              {activeOrder && (
                <div className="driver-order">
                  <div>Order <span className="oid">#{activeOrder.id}</span> — {companyById(activeOrder.company_id)?.name}</div>
                  <div style={{ color: "var(--muted)", marginTop: 2 }}>
                    {activeOrder.status === "assigned" ? "Waiting for pickup confirmation" : "En route to delivery"}
                  </div>
                  <div className="driver-actions">
                    {activeOrder.status === "assigned" && <button className="btn btn-sm btn-primary" onClick={() => onConfirmPickup(activeOrder.id)}>Confirm pickup</button>}
                    {activeOrder.status === "en_route" && <button className="btn btn-sm btn-primary" onClick={() => onConfirmDelivery(activeOrder.id)}>Confirm delivery</button>}
                    <button className="btn btn-sm" onClick={() => openOrder(activeOrder.id)}>View order</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function CompaniesView({ companies, orders, onAdd }) {
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Companies</h1>
          <div className="page-sub">Clients you cater for.</div>
        </div>
        <button className="btn btn-primary" onClick={onAdd}>＋ Add company</button>
      </div>
      <div className="company-grid">
        {companies.map((c) => {
          const orderCount = orders.filter((o) => o.company_id === c.id).length;
          return (
            <div className="company-card" key={c.id}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{c.name}</div>
              <div style={{ color: "var(--text-secondary)", fontSize: 12.5, marginTop: 6 }}>{c.contact}</div>
              <div style={{ color: "var(--muted)", fontSize: 12 }}>{c.phone}</div>
              <div style={{ marginTop: 10, fontSize: 12, color: "var(--muted)" }}>{orderCount} order{orderCount === 1 ? "" : "s"} on file</div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function OrderMap({ order }) {
  const { px, py, dx, dy } = mapCoords(order.id);
  const progress = Math.min(order.progress, 100);
  const cx = px + (dx - px) * (progress / 100);
  const cy = py + (dy - py) * (progress / 100);
  const eta = order.status === "delivered" ? "Delivered" : order.status === "en_route" ? Math.max(1, Math.round((100 - progress) / 6)) + " min" : "Not yet en route";
  return (
    <div style={{ marginTop: 6 }}>
      <div className="k" style={{ marginBottom: 6 }}>Delivery tracking (simulated GPS)</div>
      <svg viewBox="0 0 100 60" style={{ width: "100%", height: 150, background: "var(--page)", border: "1px solid var(--border)", borderRadius: 10 }}>
        <line x1={px} y1={py} x2={dx} y2={dy} stroke="var(--baseline)" strokeWidth="0.8" strokeDasharray="2,1.5" />
        <circle cx={px} cy={py} r="2.2" fill="#2a78d6" />
        <circle cx={dx} cy={dy} r="2.2" fill="#4a3aa7" />
        {order.status !== "pending" && <circle cx={cx} cy={cy} r="2.6" fill="var(--status-serious)" stroke="var(--surface-1)" strokeWidth="0.8" />}
      </svg>
      <div className="progress-wrap">
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${progress}%`, background: order.status === "delivered" ? "var(--status-good)" : "var(--status-serious)" }} /></div>
        <div className="progress-label"><span>Pickup</span><span>{order.status === "delivered" ? "Delivered" : order.status === "en_route" ? "ETA ~" + eta : eta}</span><span>Delivery</span></div>
      </div>
    </div>
  );
}

function OrderModal({ order, company, driver, drivers, onClose, onAssign, onConfirmPickup, onConfirmDelivery }) {
  const [selectedDriver, setSelectedDriver] = useState("");
  const availableDrivers = drivers.filter((d) => d.status === "available" || d.id === order.driver_id);
  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head">
          <h3>Order #{order.id} — {company?.name}</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="kv-grid">
            <div><div className="k">Status</div><div className="v"><Badge status={order.status} /></div></div>
            <div><div className="k">Amount</div><div className="v">{fmtMoney(order.amount)}</div></div>
            <div><div className="k">Requested time</div><div className="v">{order.requested_time}</div></div>
            <div><div className="k">Driver</div><div className="v">{driver ? driver.name : "Unassigned"}</div></div>
            <div style={{ gridColumn: "1/-1" }}><div className="k">Order details</div><div className="v" style={{ fontWeight: 500 }}>{order.description}</div></div>
            <div><div className="k">Pickup</div><div className="v" style={{ fontWeight: 500 }}>{order.pickup_address}</div></div>
            <div><div className="k">Delivery</div><div className="v" style={{ fontWeight: 500 }}>{order.delivery_address}</div></div>
          </div>

          {order.status === "pending" && (
            <>
              <div className="field" style={{ marginBottom: 14 }}>
                <label>Assign a driver</label>
                <select value={selectedDriver} onChange={(e) => setSelectedDriver(e.target.value)}>
                  <option value="">Select driver…</option>
                  {availableDrivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => selectedDriver && onAssign(selectedDriver)}>Assign driver</button>
            </>
          )}

          {(order.status === "assigned" || order.status === "en_route" || order.status === "delivered") && <OrderMap order={order} />}

          <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
            {order.status === "assigned" && <button className="btn btn-primary btn-sm" onClick={onConfirmPickup}>Confirm pickup</button>}
            {order.status === "en_route" && <button className="btn btn-primary btn-sm" onClick={onConfirmDelivery}>Confirm delivery</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

function AddDriverModal({ onSubmit, onClose }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ width: 420 }}>
        <div className="modal-head"><h3>Add driver</h3><button className="modal-close" onClick={onClose}>✕</button></div>
        <div className="modal-body">
          <div className="field" style={{ marginBottom: 12 }}><label>Name</label><input value={name} onChange={(e) => setName(e.target.value)} autoFocus /></div>
          <div className="field" style={{ marginBottom: 12 }}><label>Phone</label><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(555) 000-0000" /></div>
          <div className="field" style={{ marginBottom: 16 }}>
            <label>PIN (4-6 digits — driver uses this to sign in)</label>
            <input value={pin} onChange={(e) => setPin(e.target.value)} inputMode="numeric" placeholder="e.g. 4821" />
          </div>
          <button className="btn btn-primary btn-block" onClick={() => name && pin && onSubmit({ name, phone, pin })}>Add driver</button>
        </div>
      </div>
    </div>
  );
}

function AddCompanyModal({ onSubmit, onClose }) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ width: 420 }}>
        <div className="modal-head"><h3>Add company</h3><button className="modal-close" onClick={onClose}>✕</button></div>
        <div className="modal-body">
          <div className="field" style={{ marginBottom: 12 }}><label>Company name</label><input value={name} onChange={(e) => setName(e.target.value)} autoFocus /></div>
          <div className="field" style={{ marginBottom: 12 }}><label>Primary contact</label><input value={contact} onChange={(e) => setContact(e.target.value)} /></div>
          <div className="field" style={{ marginBottom: 16 }}><label>Phone</label><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(555) 000-0000" /></div>
          <button className="btn btn-primary btn-block" onClick={() => name && onSubmit({ name, contact, phone })}>Add company</button>
        </div>
      </div>
    </div>
  );
}
