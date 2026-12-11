import { Link, NavLink, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Book from "./pages/Book.jsx";
import MyBookings from "./pages/MyBookings.jsx";
import Manage from "./pages/Manage.jsx";

function RequireLogin({ children, staffOnly = false }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (staffOnly && !user.is_staff) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user, logout } = useAuth();

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">TopNotch StyleBook</Link>
        <nav>
          <NavLink to="/">Services</NavLink>
          <NavLink to="/book">Book</NavLink>
          {user && <NavLink to="/my-bookings">My bookings</NavLink>}
          {user?.is_staff && <NavLink to="/manage">Manage</NavLink>}
          {user ? (
            <button className="link-btn" onClick={logout}>Log out ({user.username})</button>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register">Sign up</NavLink>
            </>
          )}
        </nav>
      </header>
      <div className="pole" aria-hidden="true" />

      <main className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/book" element={<RequireLogin><Book /></RequireLogin>} />
          <Route path="/my-bookings" element={<RequireLogin><MyBookings /></RequireLogin>} />
          <Route path="/manage" element={<RequireLogin staffOnly><Manage /></RequireLogin>} />
        </Routes>
      </main>

      <footer className="footer">
  <div>TopNotch StyleBook, book your next cut or style online.</div>
  <div>
    &copy; {new Date().getFullYear()} Designed and built by Juliah N Wangari
    {" "}&middot;{" "}
    <a href="mailto:julienjeri2030@gmail.com">julienjeri2030@gmail.com</a>
  </div>
</footer>
</>
  );
}