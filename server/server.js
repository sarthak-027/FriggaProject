const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);


const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const express = require("express");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const serviceRoutes = require("./routes/serviceRoutes");
const deploymentRoutes = require("./routes/deploymentRoutes");

const app = express();
const port = process.env.PORT || 5000;

app.use((req, res, next) => {
  const origin = req.headers.origin;
  const isLocalViteOrigin =
    origin && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);

  if (isLocalViteOrigin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/deployments", deploymentRoutes);

app.get("/", (req, res) => {
  res.json({ success: true, message: "DeployLog API" });
});

app.use((req, res, next) => {
  const error = new Error("Route not found");
  error.statusCode = 404;
  next(error);
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.code === 11000) {
    const message = error.keyPattern?.service
      ? "Version is already deployed to this service and environment"
      : "Email is already registered";
    return res.status(409).json({
      success: false,
      message,
    });
  }

  const statusCode = error.statusCode || error.status || 500;
  const message =
    statusCode < 500 ? error.message : "Internal server error";

  res.status(statusCode).json({ success: false, message });
});

async function startServer() {
  if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.startsWith("replace-") ||
    Buffer.byteLength(process.env.JWT_SECRET, "utf8") < 32
  ) {
    throw new Error("Set a random JWT_SECRET of at least 32 bytes in the root .env file");
  }

  await connectDB();

  app.listen(port, () => {
    console.log(`DeployLog API listening on port ${port}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Failed to start DeployLog API:", error.message);
    process.exitCode = 1;
  });
}

module.exports = app;
