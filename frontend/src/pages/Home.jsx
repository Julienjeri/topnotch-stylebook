import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function Home() {
  const [services, setServices] = useState([]);
  const [stylists, setStylists] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api("/services/"), api("/stylists/")])
      .then(([s, st]) => {
        setServices(s);
        setStylists(st);
      })
      .catch((e) => setError(e.message));
  }, []);

  const barberServices = services.filter((s) => s.category === "barber");
  const salonServices = services.filter((s) => s.category === "salon");

  const ServiceCard = ({ s }) => (
    <div className="card">
      <h3>{s.name}</h3>
      <p>{s.description}</p>
      <p className="meta">
        KES {Number(s.price).toLocaleString()} &middot; {s.duration_minutes} min
      </p>
    </div>
  );

  return (
    <>
            <section className="hero">
        <div className="hero-text">
          <h1>Skip the queue. Book your cut or style.</h1>
          <p>Choose a service, pick your stylist, and take a time that suits you. Pay with M-Pesa.</p>
          <Link to="/book" className="btn">Book an appointment</Link>
        </div>
        <div className="hero-photos">
          <figure>
            <img
              src="/barber.jpg"
              alt="A barber giving a client a haircut"
              onError={(e) => { e.currentTarget.parentElement.style.display = "none"; }}
            />
            <figcaption>Barber</figcaption>
          </figure>
          <figure>
            <img
              src="/salon.jpg"
              alt="A stylist doing a client's hair"
              onError={(e) => { e.currentTarget.parentElement.style.display = "none"; }}
            />
            <figcaption>Salon</figcaption>
          </figure>
        </div>
      </section>

      {error && (
        <p className="error">Could not load data. Is the server running? ({error})</p>
      )}

      {barberServices.length > 0 && (
        <>
          <h2>Barber services</h2>
          <div className="grid">
            {barberServices.map((s) => <ServiceCard key={s.id} s={s} />)}
          </div>
        </>
      )}

      {salonServices.length > 0 && (
        <>
          <h2>Salon services</h2>
          <div className="grid">
            {salonServices.map((s) => <ServiceCard key={s.id} s={s} />)}
          </div>
        </>
      )}

      {stylists.length > 0 && (
        <>
          <h2>Our stylists</h2>
          <div className="grid">
            {stylists.map((st) => (
              <div className="card" key={st.id}>
                <h3>{st.name}</h3>
                <p className="meta">
                  {st.specialty === "both" ? "Barber and salon" : st.specialty === "barber" ? "Barber" : "Salon"}
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}