import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function MyBookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [payingId, setPayingId] = useState(null); // which booking's phone box is open
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () =>
    api("/bookings/", { token: user.token })
      .then(setBookings)
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  async function cancel(id) {
    if (!window.confirm("Cancel this booking?")) return;
    try {
      await api(`/bookings/${id}/cancel/`, { method: "POST", token: user.token });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  // Asks the backend to send the M-Pesa prompt to the customer's phone
  async function pay(id) {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const res = await api(`/bookings/${id}/pay/`, {
        method: "POST",
        token: user.token,
        body: { phone },
      });
      setMessage(res.detail + " Waiting for your payment...");
      checkStatus(id, 0);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  // Checks every 5 seconds (up to about a minute) whether the payment went through
  function checkStatus(id, tries) {
    setTimeout(async () => {
      try {
        const res = await api(`/bookings/${id}/payment-status/`, { token: user.token });
        if (res.status === "paid") {
          setMessage("Payment received. Thank you!");
          setBusy(false);
          setPayingId(null);
          load();
          return;
        }
        if (res.status === "failed") {
          setMessage("");
          setError(res.message || "The payment failed or was cancelled.");
          setBusy(false);
          load();
          return;
        }
      } catch {
        // ignore and try again
      }
      if (tries < 12) {
        checkStatus(id, tries + 1);
      } else {
        setMessage("Still waiting. Refresh this page in a moment to see the result.");
        setBusy(false);
      }
    }, 5000);
  }

  function openPay(id) {
    setPayingId(id);
    setPhone("");
    setError("");
    setMessage("");
  }

  const paymentLabel = (p) => (p === "unpaid" ? "not paid" : p);

  return (
    <>
      <h1>My bookings</h1>
      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}
      {bookings.length === 0 && (
        <p>You have no bookings yet. <Link to="/book">Book your first appointment</Link>.</p>
      )}

      <div className="list">
        {bookings.map((b) => (
          <div className={`row row-${b.status}`} key={b.id}>
            <div className="info">
              <strong>{b.service_name}</strong> with {b.stylist_name}
              <div className="meta">
                {b.date} at {b.time.slice(0, 5)} &middot; KES {Number(b.price).toLocaleString()}
              </div>
            </div>

            <div className="row-side">
              <div className="tags">
                <span className={`tag ${b.status}`}>Booking: {b.status}</span>
                {b.status !== "cancelled" && (
                  <span className={`tag ${b.payment_status}`}>Payment: {paymentLabel(b.payment_status)}</span>
                )}
              </div>

              <div className="row-actions">
                {b.status !== "cancelled" && b.payment_status !== "paid" && payingId !== b.id && (
                  <button className="btn small" onClick={() => openPay(b.id)}>Pay with M-Pesa</button>
                )}
                {(b.status === "pending" || b.status === "confirmed") && b.payment_status !== "paid" && (
                  <button className="link-btn" onClick={() => cancel(b.id)}>Cancel</button>
                )}
              </div>
            </div>

            {payingId === b.id && (
              <div className="payform">
                <input
                  placeholder="M-Pesa number e.g. 0712345678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                <button className="btn small" disabled={busy} onClick={() => pay(b.id)}>
                  {busy ? "Waiting..." : `Pay KES ${b.price}`}
                </button>
                <button className="btn small outline" disabled={busy} onClick={() => setPayingId(null)}>
                  Close
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}