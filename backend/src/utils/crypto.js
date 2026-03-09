const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const AES_ALGO = "aes-256-gcm";

// --- Key storage setup ---
// Keys are stored in /app/keys (two levels up from this file) so they can be
// mounted to a Docker volume at /app/keys. Private key must stay server-side only.
const KEYS_DIR = path.join(__dirname, "..", "..", "keys");
const OLD_KEYS_DIR = path.join(__dirname, "..", "keys");
const PRIVATE_KEY_PATH = path.join(KEYS_DIR, "ed25519_private.pem");
const PUBLIC_KEY_PATH = path.join(KEYS_DIR, "ed25519_public.pem");

// Ensure keys directory exists
if (!fs.existsSync(KEYS_DIR)) fs.mkdirSync(KEYS_DIR, { recursive: true });

// If keys exist in the old location (during upgrade), copy them to the new
// location so the mounted volume can persist them.
if (fs.existsSync(OLD_KEYS_DIR) && !fs.existsSync(path.join(KEYS_DIR, "ed25519_public.pem"))) {
  try {
    const files = fs.readdirSync(OLD_KEYS_DIR);
    files.forEach((f) => {
      const src = path.join(OLD_KEYS_DIR, f);
      const dst = path.join(KEYS_DIR, f);
      if (fs.existsSync(src) && !fs.existsSync(dst)) fs.copyFileSync(src, dst);
    });
  } catch (e) {
    // non-fatal
  }
}

// If keys don't exist, generate a new Ed25519 key pair and save PEMs.
if (!fs.existsSync(PRIVATE_KEY_PATH) || !fs.existsSync(PUBLIC_KEY_PATH)) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");

  // Export PEM encoded keys (private: PKCS8, public: SPKI)
  const privatePem = privateKey.export({ type: "pkcs8", format: "pem" });
  const publicPem = publicKey.export({ type: "spki", format: "pem" });

  // Write private key with restrictive permissions where possible
  try {
    fs.writeFileSync(PRIVATE_KEY_PATH, privatePem, { mode: 0o600 });
  } catch (e) {
    // fallback without mode on some platforms
    fs.writeFileSync(PRIVATE_KEY_PATH, privatePem);
  }
  fs.writeFileSync(PUBLIC_KEY_PATH, publicPem);
}

// Load keys
const PRIVATE_KEY_PEM = fs.readFileSync(PRIVATE_KEY_PATH, "utf8");
const PUBLIC_KEY_PEM = fs.readFileSync(PUBLIC_KEY_PATH, "utf8");

// --- Encryption helpers (unchanged AES-256-GCM) ---
const SERVER_SECRET = process.env.CRYPTO_SECRET || "super-secret-key-32-bytes!!";

function encrypt(text) {
  const iv = crypto.randomBytes(12);
  const key = crypto.createHash("sha256").update(SERVER_SECRET).digest();

  const cipher = crypto.createCipheriv(AES_ALGO, key, iv);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");

  const authTag = cipher.getAuthTag().toString("hex");

  return {
    encrypted,
    iv: iv.toString("hex"),
    authTag,
  };
}

function decrypt(encrypted, iv, authTag) {
  const key = crypto.createHash("sha256").update(SERVER_SECRET).digest();
  const decipher = crypto.createDecipheriv(AES_ALGO, key, Buffer.from(iv, "hex"));

  decipher.setAuthTag(Buffer.from(authTag, "hex"));

  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}

// --- Ed25519 signing helpers ---
// We sign the ciphertext bytes (hex -> raw bytes) to ensure authenticity/integrity
// of the encrypted payload. Ed25519 provides fast, secure signatures with small
// keys and signatures; it's preferred over RSA for modern applications.

/**
 * sign(dataHex) -> signatureHex
 * - dataHex: string containing hex-encoded ciphertext
 * - returns: hex-encoded signature
 *
 * Why Ed25519: small keys, high performance, and strong security properties
 * (collision resistance, unforgeability). Using the private key only on the
 * server ensures signatures cannot be created by attackers.
 */
function sign(dataHex) {
  const data = Buffer.from(dataHex, "hex");
  const sig = crypto.sign(null, data, PRIVATE_KEY_PEM); // null algo for Ed25519
  return sig.toString("hex");
}

/**
 * verify(dataHex, signatureHex) -> boolean
 * - verifies signatureHex over dataHex using the public Ed25519 key
 * - returns true when signature is valid
 *
 * Security properties: authenticity (signature from server's private key),
 * integrity (data unchanged), non-repudiation (sender cannot deny signature),
 * assuming private key secrecy.
 */
function verify(dataHex, signatureHex) {
  try {
    const data = Buffer.from(dataHex, "hex");
    const sig = Buffer.from(signatureHex, "hex");
    return crypto.verify(null, data, PUBLIC_KEY_PEM, sig);
  } catch (e) {
    return false;
  }
}

module.exports = { encrypt, decrypt, sign, verify, PRIVATE_KEY_PATH, PUBLIC_KEY_PATH };
