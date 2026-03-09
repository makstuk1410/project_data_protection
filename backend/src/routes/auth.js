const express = require("express");
const jwt = require("jsonwebtoken");
const argon2 = require("argon2");
const QRCode = require("qrcode");
const speakeasy = require("speakeasy");

const db = require("../db");
const auth = require("../middleware/auth");

const router = express.Router();

// helpers
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function validatePassword(password) {
  if (typeof password !== "string") return false;
  if (password.length < 8) return false;
  // at least one lower, one upper, one digit, one special
  const lower = /[a-z]/;
  const upper = /[A-Z]/;
  const digit = /[0-9]/;
  const special = /[^A-Za-z0-9]/;
  return lower.test(password) && upper.test(password) && digit.test(password) && special.test(password);
}

function isLocked(user) {
  if (!user || !user.lock_until) return false;
  const now = Math.floor(Date.now() / 1000);
  return user.lock_until > now;
}

async function recordFailedAttempt(userId, cb) {
  const now = Math.floor(Date.now() / 1000);
  db.get(
    "SELECT login_attempts, lock_until FROM users WHERE id = ?",
    [userId],
    (err, row) => {
      if (err) return cb && cb(err);
      let attempts = 1;
      if (row && typeof row.login_attempts === "number") attempts = row.login_attempts + 1;

      const updates = [];
      const params = [];

      if (attempts >= 3) {
        // lock for 10 minutes
        const lockUntil = now + 10 * 60;
        updates.push("login_attempts = ?", "lock_until = ?");
        params.push(attempts, lockUntil, userId);
      } else {
        updates.push("login_attempts = ?");
        params.push(attempts, userId);
      }

      const sql = `UPDATE users SET ${updates.join(", ")} WHERE id = ?`;
      db.run(sql, params, cb);
    }
  );
}

function resetAttempts(userId, cb) {
  db.run(
    "UPDATE users SET login_attempts = 0, lock_until = NULL WHERE id = ?",
    [userId],
    cb
  );
}

/* =========================
   REJESTRACJA
========================= */
router.post("/register", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Nieprawidłowe dane" });
  }

  if (!validatePassword(password)) {
    return res.status(400).json({ error: "Hasło nie spełnia wymagań bezpieczeństwa" });
  }

  try {
    const hash = await argon2.hash(password);

    db.run(
      "INSERT INTO users (email, password, login_attempts, lock_until) VALUES (?, ?, 0, NULL)",
      [email, hash],
      (err) => {
        if (err) return res.status(400).json({ error: "Błąd rejestracji" });
        res.json({ message: "OK" });
      }
    );
  } catch {
    res.status(500).json({ error: "Błąd serwera" });
  }
});

/* =========================
   LOGOWANIE (ETAP 1)
========================= */
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  db.get(
    "SELECT * FROM users WHERE email = ?",
    [email],
    async (err, user) => {
      const genericError = () => res.status(401).json({ error: "Błąd logowania" });

      if (!user) {
        await sleep(1000);
        return genericError();
      }

      if (isLocked(user)) {
        return genericError();
      }

      let valid = false;
      try {
        valid = await argon2.verify(user.password, password);
      } catch (e) {
        valid = false;
      }

      if (!valid) {
        await sleep(1000);
        await new Promise((resolve) => recordFailedAttempt(user.id, resolve));
        return genericError();
      }

      // successful password auth -> reset attempts
      await new Promise((resolve) => resetAttempts(user.id, resolve));

      if (user.twofa_enabled) {
        return res.json({ twofaRequired: true, userId: user.id });
      }

      const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: "1h" });
      res.json({ token });
    }
  );
});

/* =========================
   LOGOWANIE 2FA
========================= */
router.post("/login/2fa", (req, res) => {
  const { userId, token } = req.body;

  db.get(
    "SELECT * FROM users WHERE id = ?",
    [userId],
    (err, user) => {
      const generic2FAError = () => res.status(401).json({ error: "Błąd 2FA" });

      if (!user || !user.twofa_secret) {
        return generic2FAError();
      }

      if (isLocked(user)) {
        return generic2FAError();
      }

      const verified = speakeasy.totp.verify({
        secret: user.twofa_secret,
        encoding: "base32",
        token,
        window: 1,
      });

      if (!verified) {
        (async () => {
          await sleep(1000);
          await new Promise((resolve) => recordFailedAttempt(user.id, resolve));
        })();
        return generic2FAError();
      }

      // success -> reset attempts
      db.run("UPDATE users SET login_attempts = 0, lock_until = NULL WHERE id = ?", [user.id]);

      const jwtToken = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: "1h" });
      res.json({ token: jwtToken });
    }
  );
});

/* =========================
   2FA SETUP
========================= */
router.post("/2fa/setup", auth, async (req, res) => {
  const secret = speakeasy.generateSecret({
    length: 20,
    name: `SecureMail (${req.userId})`,
  });

  db.run(
    "UPDATE users SET twofa_secret = ? WHERE id = ?",
    [secret.base32, req.userId],
    async () => {
      const qr = await QRCode.toDataURL(secret.otpauth_url);
      res.json({ qr });
    }
  );
});

/* =========================
   2FA VERIFY
========================= */
router.post("/2fa/verify", auth, (req, res) => {
  const { token } = req.body;

  db.get(
    "SELECT twofa_secret FROM users WHERE id = ?",
    [req.userId],
    (err, user) => {
      const verified = speakeasy.totp.verify({
        secret: user.twofa_secret,
        encoding: "base32",
        token,
        window: 2,
      });

      if (!verified) {
        return res.status(400).json({ error: "Nieprawidłowy kod" });
      }

      db.run(
        "UPDATE users SET twofa_enabled = 1 WHERE id = ?",
        [req.userId]
      );

      res.json({ message: "2FA włączone" });
    }
  );
});

module.exports = router;
