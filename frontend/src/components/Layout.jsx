import { NavLink, Outlet, useNavigate } from "react-router-dom";

export default function Layout() {
  const navigate = useNavigate();
  const logout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };
  return (
    <>
      <header className="nav">
        <div className="logo"><span>◆</span> BankApp</div>
        <nav className="links">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/history">History</NavLink>
        </nav>
        <button className="logout" onClick={logout}>Logout</button>
      </header>
      <main className="page"><Outlet /></main>
    </>
  );
}