import { useState } from "react";
import api from "./api";

export default function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [twofaStep, setTwofaStep] = useState(null);
  const [userId, setUserId] = useState(null);
  const [twofaCode, setTwofaCode] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async () => {
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { email, password });

      if (res.data.twofaRequired) {
        setUserId(res.data.userId);
        setTwofaStep(true);
      } else {
        localStorage.setItem("token", res.data.token);
        onLogin();
      }
    } catch (e) {
      alert("Błąd logowania");
    } finally {
      setLoading(false);
    }
  };

  const submit2fa = async () => {
    setLoading(true);
    try {
      const res = await api.post("/auth/login/2fa", { userId, token: twofaCode });
      localStorage.setItem("token", res.data.token);
      onLogin();
    } catch {
      alert("Błędny kod 2FA");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth">
      <h2>Logowanie</h2>

      {!twofaStep && (
        <div className="form">
          <input placeholder="email" value={email} onChange={e => setEmail(e.target.value)} />
          <input type="password" placeholder="hasło" value={password} onChange={e => setPassword(e.target.value)} />
          <button className="btn" onClick={login} disabled={loading}>Zaloguj</button>
        </div>
      )}

      {twofaStep && (
        <div className="form">
          <p>Włączone 2FA — podaj kod z aplikacji</p>
          <input placeholder="kod 2FA" value={twofaCode} onChange={e => setTwofaCode(e.target.value)} />
          <button className="btn" onClick={submit2fa} disabled={loading}>Wyślij kod</button>
        </div>
      )}
    </div>
  );
}
