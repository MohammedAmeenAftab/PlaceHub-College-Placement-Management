import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import routes from "./routes/index.js";
import ApiError from "./utils/ApiError.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Number of proxies in front of the API (Render = 1; Render behind a Vercel rewrite = 2). Needed for secure cookies and correct client IPs.
app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: (process.env.CLIENT_URL || "http://localhost:5173").split(","),
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
if (process.env.NODE_ENV !== "production") app.use(morgan("dev"));

app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, max: 1000, standardHeaders: true, legacyHeaders: false }));

// Block NoSQL operator injection: query values must be plain strings (rejects ?field[$ne]=x and repeated params)
app.use("/api", (req, res, next) => {
  for (const [key, value] of Object.entries(req.query)) {
    if (value !== null && typeof value === "object") return next(new ApiError(400, `Invalid query parameter: ${key}`));
  }
  next();
});

app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

export default app;
