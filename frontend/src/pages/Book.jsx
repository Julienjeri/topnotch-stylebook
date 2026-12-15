import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

const today = () => new Date().toISOString().slice(0, 10);

export default function Book() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [stylists, setStylists] = useState([]);
  const [category, setCategory] = useState("");
  const [form, setForm] = useState({ service: "", stylist: "", date: today(), time: "" });
  const [slots, setSlots] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api("/services/"), api("/stylists/")])
      .then(([s, st]) => {
        setServices(s);
        setStylists(st);
      })
      .catch((e) => setError(e.message));
  }, []);

  // Only services of the chosen category (Barber or Salon)
  const shownServices = services.filter((s) => !category || s.category === category);

  // Only show stylists who do this kind of service (barber or salon)
  const chosenService = services.find((s) => String(s.id) === form.service);
    const chosenStylist = stylists.find((st) => String(st.id) === form.stylist);
  const availableStylists = stylists.filter(
    (st) => !chosenService || st.specialty === "both" || st.specialty === chosenService.category
  );

  // Reload free times whenever the stylist or date changes
  useEffect(() => {
    if (!form.stylist || !form.date) {
      setSlots([]);
      return;
    }
    api(`/slots/?stylist=${form.stylist}&date=${form.date}`)
      .then(setSlots)
      .catch((e) => setError(e.message));
  }, [form.stylist, form.date]);

  const pickCategory = (c) => {
    setCategory(c);
    setForm({ ...form, service: "", stylist: "", time: "" });
  };
  const changeService = (e) => setForm({ ...form, service: e.target.value, stylist: "", time: "" });
  const changeStylist = (e) => setForm({ ...form, stylist: e.target.value, time: "" });
  const changeDate = (e) => setForm({ ...form, date: e.target.value, time: "" });

  // Hide times that have already passed today
  const isPast = (t) => form.date === today() && t <= new Date().toTimeString().slice(0, 5);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!form.time) {
      setError("Choose a time.");
      return;
    }
    setBusy(true);
    try {
      await api("/bookings/", { method: "POST", token: user.token, body: form });
      navigate("/my-bookings");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h1>Book an appointment</h1>

      <fieldset>
        <legend>What are you booking?</legend>
        <div className="slots">
          <button
            type="button"
            className={`slot ${category === "barber" ? "on" : ""}`}
            onClick={() => pickCategory("barber")}
          >
            Barber
          </button>
          <button
            type="button"
            className={`slot ${category === "salon" ? "on" : ""}`}
            onClick={() => pickCategory("salon")}
          >
            Salon
          </button>
        </div>
      </fieldset>

      <label>Service
        <select value={form.service} onChange={changeService} required>
          <option value="">Choose a service</option>
          {shownServices.map((s) => (
            <option key={s.id} value={s.id}>{s.name} (KES {Number(s.price).toLocaleString()})</option>
          ))}
        </select>
      </label>

      <label>Stylist
        <select value={form.stylist} onChange={changeStylist} required>
          <option value="">Choose a stylist</option>
          {availableStylists.map((st) => (
            <option key={st.id} value={st.id}>{st.name}</option>
          ))}
        </select>
      </label>

      <label>Date
        <input type="date" min={today()} value={form.date} onChange={changeDate} required />
      </label>

      <fieldset>
        <legend>Time</legend>
        {!form.stylist && <p className="meta">Choose a stylist to see free times.</p>}
        <div className="slots">
          {slots.map((s) => (
            <button
              type="button"
              key={s.time}
              disabled={!s.free || isPast(s.time)}
              className={`slot ${form.time === s.time ? "on" : ""}`}
              onClick={() => setForm({ ...form, time: s.time })}
            >
              {s.time}{!s.free && " (booked)"}
            </button>
          ))}
        </div>
      </fieldset>

            {chosenService && (
        <div className="summary">
          <strong>Your booking</strong>
          <div>
            {chosenService.name} &middot; KES {Number(chosenService.price).toLocaleString()} &middot; {chosenService.duration_minutes} min
          </div>
          <div className="meta">
            {chosenStylist ? chosenStylist.name : "No stylist chosen yet"} &middot; {form.date}
            {form.time ? ` at ${form.time}` : ""}
          </div>
        </div>
      )}
      {error && <p className="error">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? "Booking..." : "Confirm booking"}</button>
    </form>
  );
}