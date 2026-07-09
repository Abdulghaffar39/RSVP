import express from "express";
import cors from "cors";
import { Prisma } from "@prisma/client";
import { authRouter } from "./routes/auth.routes";
import { eventsRouter } from "./routes/events.routes";
import { guestsRouter } from "./routes/guests.routes";
import { uploadsRouter } from "./routes/uploads.routes";

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim());

export const app = express();

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use("/auth", authRouter);
app.use("/events", eventsRouter);
app.use("/guests", guestsRouter);
app.use("/uploads", uploadsRouter);

app.use((_req, res) => res.status(404).json({ error: "Not found" }));

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // P2003: a foreign key referenced a row that doesn't exist — in this app that
    // almost always means the request's JWT carries a userId that's stale for
    // whichever database DATABASE_URL currently points at.
    if (err.code === "P2003") {
      console.warn(`P2003 foreign key violation on field: ${String(err.meta?.field_name)}`);
      return res.status(409).json({
        error: "That reference no longer exists (e.g. your account). Please log in again and retry.",
      });
    }
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Record not found" });
    }
  }

  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});
