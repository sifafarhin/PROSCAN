import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import { connectDB } from "./src/config/db.js";
import inspectionRoutes from "./src/routes/inspectionRoutes.js";
import mobileRoutes from "./src/routes/mobileRoutes.js";

const app = express();
const PORT = process.env.PORT || 5003;

app.use(
  cors({
    origin: true,
  })
);

app.use(helmet());
app.use(morgan("dev"));

app.use(express.json({ limit: "10mb" }));

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "ProScan API is running",
    database: "connected",
  });
});

app.use("/api/inspections", inspectionRoutes);
app.use(
  "/api/mobile",
  mobileRoutes
);
app.use((err, req, res, next) => {
  console.error("Global error:", err);

  res.status(500).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

async function startServer() {
  await connectDB();
}
  app.listen(
  PORT,
  "0.0.0.0",
  () => {
    console.log(
      "======================================"
    );

    console.log(
      "       PROSCAN BACKEND ONLINE"
    );

    console.log(
      "======================================"
    );

    console.log(
      `Server: http://localhost:${PORT}`
    );

    console.log(
      `LAN:    http://0.0.0.0:${PORT}`
    );

    console.log(
      `Health: http://localhost:${PORT}/api/health`
    );

    console.log(
      `AI:     http://localhost:${PORT}/api/inspections/analyze`
    );
  }
  );
startServer();