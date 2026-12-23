import cors from "cors";
import express from "express";
import { errorHandler } from "./middlewares/errorHandler.js";
import apiRoutes from "./routes/index.js";
import { AppError } from "./utils/AppError.js";
import { UPLOADS_ROOT } from "./utils/files.js";
import { logger } from "./utils/logger.js";

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:8081")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Minimal request logger
app.use((req, res, next) => {
  const started = Date.now();
  res.on("finish", () => {
    logger.info(`${req.method} ${req.originalUrl}`, {
      status: res.statusCode,
      ms: Date.now() - started,
    });
  });
  next();
});

// Serve local uploaded media statically:
//   /uploads/music/<userId>/<file>
//   /uploads/recitations/<userId>/<file>
//   /uploads/cover-art/<userId>/<file>
app.use("/uploads", express.static(UPLOADS_ROOT));

// API routes
app.use("/api", apiRoutes);

// 404 catch-all
app.use((req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
});

// Global error handler
app.use(errorHandler);

export default app;
