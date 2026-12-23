import "dotenv/config";
import app from "./app.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { ensureUploadDirs } from "./utils/files.js";
import { logger } from "./utils/logger.js";

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  ensureUploadDirs();
  await connectDB();

  const server = app.listen(PORT, () => {
    logger.info(`Marginalia server listening on http://localhost:${PORT}`);
  });

  async function shutdown(signal) {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  }

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

start().catch((err) => {
  logger.error("Failed to start server", {
    message: err instanceof Error ? err.message : String(err),
    stack: err instanceof Error ? err.stack : undefined,
  });
  process.exit(1);
});
