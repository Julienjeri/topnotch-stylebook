import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function Manage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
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

  return (
    <>
      <h1>All bookings</h1>
      {error && <p className="error">{error}</p>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Service</th>
              <th>Stylist</th>
              <th>When</th>
              <th>Booking</th>
              <th>Payment</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id}>
                <td>{b.customer_name}</td>
                <td>{b.service_name}</td>
                <td>{b.stylist_name}</td>
                <td>{b.date} {b.time.slice(0, 5)}</td>
                <td><span className={`tag ${b.status}`}>{b.status}</span></td>
                <td>
                  <span className={`tag ${b.payment_status}`}>
                    {b.payment_status === "unpaid" ? "not paid" : b.payment_status}
                  </span>
                </td>
                <td className="actions">
                  <button className="link-btn" onClick={() => setStatus(b.id, "confirmed")}>Confirm</button>
                  <button className="link-btn" onClick={() => setStatus(b.id, "completed")}>Complete</button>
                  <button className="link-btn" onClick={() => setStatus(b.id, "cancelled")}>Cancel</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {bookings.length === 0 && <p style={{ padding: "1rem" }}>No bookings yet.</p>}
      </div>
    </>
  );
}