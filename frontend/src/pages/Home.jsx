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
    <div className="card service-card">
      <h3>{s.name}</h3>
      <p>{s.description}</p>
      <div className="service-foot">
        <div>
          <span className="price">KES {Number(s.price).toLocaleString()}</span>
          <span className="meta"> &middot; {s.duration_minutes} min</span>
        </div>
        <Link to="/book" className="btn small">Book</Link>
      </div>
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
            <a href="#barber-services">
              <img
                src="/barber.jpg"
                alt="A barber giving a client a haircut"
                onError={(e) => { e.currentTarget.closest("figure").style.display = "none"; }}
              />
            </a>
            <figcaption>Barber</figcaption>
          </figure>
                     <figure>
            <a href="#salon-services">
              <img
                src="/salon.jpg"
                alt="A stylist doing a client's hair"
                onError={(e) => { e.currentTarget.closest("figure").style.display = "none"; }}
              />
            </a>
            <figcaption>Salon</figcaption>
          </figure>
        </div>
      </section>

            <section className="trust">
        <div>
          <strong>Barber and salon</strong>
          <span>Cuts, braids, beard trims and more</span>
        </div>
        <div>
          <strong>Easy booking</strong>
          <span>Choose your stylist and a free time</span>
        </div>
        <div>
          <strong>Pay with M-Pesa</strong>
          <span>Pay from your phone, and your booking is confirmed</span>
        </div>
      </section>
      {error && (
        <p className="error">Could not load data. Is the server running? ({error})</p>
      )}

      {barberServices.length > 0 && (
        <>
          <h2 id="barber-services">Barber services</h2>
          <div className="grid">
            {barberServices.map((s) => <ServiceCard key={s.id} s={s} />)}
          </div>
        </>
      )}

      {salonServices.length > 0 && (
        <>
          <h2 id="salon-services">Salon services</h2>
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
              <div className="card stylist-card" key={st.id}>
                <div className="avatar">
                  {st.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                </div>
                <div>
                  <h3>{st.name}</h3>
                  <p className="meta">
                    {st.specialty === "both" ? "Barber and salon" : st.specialty === "barber" ? "Barber" : "Salon"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}