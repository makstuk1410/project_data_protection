process.env.JWT_SECRET = "super-secret-key";
const express = require("express");
const cors = require("cors");
require("./db");
// Ensure crypto helpers run at startup so Ed25519 keys are generated
// and available before any route handling (keys are created under /app/keys).
require("./utils/crypto");

const authRoutes = require("./routes/auth");
const protectedRoutes = require("./routes/protected");
const messageRoutes = require("./routes/messages");


const app = express();
app.use(cors());
app.use(express.json());

app.use("/auth", authRoutes);
app.use("/protected", protectedRoutes);
app.use("/messages", messageRoutes);


app.listen(3000, () => {
  console.log("Backend działa na porcie 3000");
});
