import express from "express";
import { addMobileClient } from "../services/mobileEventService.js";

const router = express.Router();

router.get("/events", (req, res) => {
  res.setHeader(
    "Content-Type",
    "text/event-stream"
  );

  res.setHeader(
    "Cache-Control",
    "no-cache"
  );

  res.setHeader(
    "Connection",
    "keep-alive"
  );

  res.setHeader(
    "X-Accel-Buffering",
    "no"
  );

  if (res.flushHeaders) {
    res.flushHeaders();
  }

  res.write(
    `data: ${JSON.stringify({
      type: "CONNECTED",
      message: "ProScan mobile inspection channel connected",
    })}\n\n`
  );

  addMobileClient(res);
});

export default router;