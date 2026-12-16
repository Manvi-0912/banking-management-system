import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function Login() {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (mode === "register") {
        await api.post("/auth/register", { name, email, password });
      }
      const res = await api.post("/auth/login", { email, password });
      localStorage.setItem("token", res.data.access_token);
      navigate("/dashboard");
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Please check your details and try again");
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-brand">
          <span className="auth-dot"></span> BankApp
        </div>

        <div className="auth-hero-body">
          <h1>Secure banking,<br />made simple.</h1>
          <p>Manage your money, track every transaction and stay protected with live fraud monitoring.</p>

          <ul className="auth-points">
            <li>Instant deposits, withdrawals and transfers</li>
            <li>Fraud checks on every transaction</li>
            <li>Separate access for customers, staff and admins</li>
          </ul>
        </div>

        <div className="auth-visual">
          <div className="auth-glow"></div>
          <div className="auth-card-demo">
            <div className="auth-chip"></div>
            <div className="auth-card-number">**** **** **** 4821</div>
            <div className="auth-card-row">
              <span>BANKAPP</span>
              <span>SAVINGS</span>
            </div>
          </div>
          <div className="auth-shield">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5l8-3z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
          </div>
        </div>

        <div className="auth-credit">Software Engineering mini project | Manvi and Manshi | BCET Durgapur</div>
      </div>

      <div className="auth-panel">
        <div className="auth-box">
          <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
          <p className="auth-sub">
            {mode === "login" ? "Log in to continue to your dashboard." : "It takes less than a minute."}
          </p>

          <div className="tabs">
            <button type="button" className={mode === "login" ? "tab active" : "tab"} onClick={() => setMode("login")}>Login</button>
            <button type="button" className={mode === "register" ? "tab active" : "tab"} onClick={() => setMode("register")}>Register</button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === "register" && (
              <input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} required />
            )}
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            {error && <p className="error">{error}</p>}
            <button type="submit" className="primary">{mode === "login" ? "Login" : "Create account"}</button>
          </form>
        </div>
      </div>
    </div>
  );
}