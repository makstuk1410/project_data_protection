import { useState, useEffect } from "react";
import Login from "./Login";
import Register from "./Register";
import Inbox from "./Inbox";
import api from "./api";
import "./App.css";

export default function App() {
  const [view, setView] = useState("login");
  const [userId, setUserId] = useState(null);

  const loadMe = async () => {
    try {
      const res = await api.get("/protected/me");
      setUserId(res.data.userId);
    } catch {
      setUserId(null);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      setView("inbox");
      loadMe();
    }
  }, []);

  const onLogout = () => {
    localStorage.removeItem("token");
    setUserId(null);
    setView("login");
  };

  return (
    <div className="app">
      <header className="header">
        <h1>SecureMail</h1>
        <div className="header-right">
          {userId && <span className="muted">ID: {userId}</span>}
          {view === "inbox" && (
            <button className="btn" onClick={onLogout}>Wyloguj</button>
          )}
        </div>
      </header>

      <main className="main">
        {view === "inbox" && <Inbox onLogout={onLogout} />}

        {view === "login" && (
          <div className="card">
            <Login onLogin={() => { setView("inbox"); loadMe(); }} />
            <div className="small-actions">
              <button className="link" onClick={() => setView("register")}>Rejestracja</button>
            </div>
          </div>
        )}

        {view === "register" && (
          <div className="card">
            <Register onRegistered={() => setView("login")} />
            <div className="small-actions">
              <button className="link" onClick={() => setView("login")}>Powrót do logowania</button>
            </div>
          </div>
        )}
      </main>

      <footer className="footer">© SecureMail</footer>
    </div>
  );
}
