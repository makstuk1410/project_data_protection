import { useState } from "react";
import api from "./api";

export default function Register({ onRegistered }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const register = async () => {
    setLoading(true);
    try {
      await api.post("/auth/register", { email, password });
      alert("Konto utworzone, możesz się zalogować");
      onRegistered();
    } catch (e) {
      alert(e?.response?.data?.error || "Błąd rejestracji");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth">
      <h2>Rejestracja</h2>
      <div className="form">
        <input placeholder="email" value={email} onChange={e => setEmail(e.target.value)} />
        <input type="password" placeholder="hasło" value={password} onChange={e => setPassword(e.target.value)} />
        <button className="btn" onClick={register} disabled={loading}>Zarejestruj</button>
      </div>
    </div>
  );
}
