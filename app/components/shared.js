"use client";

export const STATUS_META = {
  pending: { label: "Pending", color: "var(--status-warning)", icon: "●" },
  assigned: { label: "Assigned", color: "#2a78d6", icon: "●" },
  en_route: { label: "En route", color: "var(--status-serious)", icon: "▲" },
  delivered: { label: "Delivered", color: "var(--status-good)", icon: "✓" },
};

export function fmtMoney(n) {
  return "$" + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function Badge({ status }) {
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
export function mapCoords(id) {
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

export function OrderMap({ order }) {
  const { px, py, dx, dy } = mapCoords(order.id);
  const progress = Math.min(order.progress, 100);
  const cx = px + (dx - px) * (progress / 100);
  const cy = py + (dy - py) * (progress / 100);
  const eta =
    order.status === "delivered" ? "Delivered" : order.status === "en_route" ? Math.max(1, Math.round((100 - progress) / 6)) + " min" : "Not yet en route";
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
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%`, background: order.status === "delivered" ? "var(--status-good)" : "var(--status-serious)" }} />
        </div>
        <div className="progress-label"><span>Pickup</span><span>{order.status === "delivered" ? "Delivered" : order.status === "en_route" ? "ETA ~" + eta : eta}</span><span>Delivery</span></div>
      </div>
    </div>
  );
}
