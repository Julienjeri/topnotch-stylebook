import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

const FILTERS = ["all", "pending", "confirmed", "completed", "cancelled"];

export default function Manage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");

  const load = () =>
    api("/bookings/", { token: user.token })
      .then(setBookings)
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  async function setStatus(id, status) {
    try {
      await api(`/bookings/${id}/set-status/`, {
        method: "POST",
        token: user.token,
        body: { status },
      });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  const shown = bookings.filter((b) => filter === "all" || b.status === filter);
  const count = (f) => (f === "all" ? bookings.length : bookings.filter((b) => b.status === f).length);
  const paymentLabel = (p) => (p === "unpaid" ? "not paid" : p);

  return (
    <>
      <h1>All bookings</h1>
      {error && <p className="error">{error}</p>}

      <div className="filters">
        {FILTERS.map((f) => (
          <button
            type="button"
            key={f}
            className={`slot ${filter === f ? "on" : ""}`}
            onClick={() => setFilter(f)}
          >
            {f[0].toUpperCase() + f.slice(1)} ({count(f)})
          </button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Service</th>
              <th>Stylist</th>
              <th>When</th>
              <th>Price</th>
              <th>Booking</th>
              <th>Payment</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((b) => (
              <tr key={b.id}>
                <td>{b.customer_name}</td>
                <td>{b.service_name}</td>
                <td>{b.stylist_name}</td>
                <td>{b.date} {b.time.slice(0, 5)}</td>
                <td>KES {Number(b.price).toLocaleString()}</td>
                <td><span className={`tag ${b.status}`}>{b.status}</span></td>
                <td><span className={`tag ${b.payment_status}`}>{paymentLabel(b.payment_status)}</span></td>
                <td>
                  <div className="actions">
                    {b.status === "pending" && (
                      <button className="link-btn" onClick={() => setStatus(b.id, "confirmed")}>Confirm</button>
                    )}
                    {b.status === "confirmed" && (
                      <button className="link-btn" onClick={() => setStatus(b.id, "completed")}>Complete</button>
                    )}
                    {(b.status === "pending" || b.status === "confirmed") && (
                      <button className="link-btn" onClick={() => setStatus(b.id, "cancelled")}>Cancel</button>
                    )}
                    {(b.status === "completed" || b.status === "cancelled") && (
                      <span className="meta">No actions</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p style={{ padding: "1rem" }}>No bookings here.</p>}
      </div>
    </>
  );
}