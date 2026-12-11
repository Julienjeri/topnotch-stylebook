import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ first_name: "", username: "", email: "", password: "" });
  const [error, setError] = useState("");

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const data = await api("/auth/register/", { method: "POST", body: form });
      login(data);
      navigate("/book");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h1>Create an account</h1>
      <label>Your name
        <input value={form.first_name} onChange={set("first_name")} required />
      </label>
      <label>Username
        <input value={form.username} onChange={set("username")} required />
      </label>
      <label>Email
        <input type="email" value={form.email} onChange={set("email")} required />
      </label>
      <label>Password (at least 6 characters)
        <input type="password" value={form.password} onChange={set("password")} minLength={6} required />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn">Sign up</button>
      <p className="meta">Already have an account? <Link to="/login">Log in</Link></p>
    </form>
  );
}