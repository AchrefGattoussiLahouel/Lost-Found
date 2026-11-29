import express from "express";
import swaggerUi from "swagger-ui-express";
import spec from "../docs/swagger/index.js";
import errorHandler from "./middlewares/errorHandler.js";
import authRoutes from "./routes/auth.routes.js";
import postRoutes from "./routes/post.routes.js";
import matchRoutes from "./routes/match.routes.js";
import restitutionRoutes from "./routes/restitution.routes.js";
import notificationRoutes from "./routes/notification.routes.js";

import reportRoutes from "./routes/report.routes.js";
import moderationRoutes from "./routes/moderation.routes.js";
import searchRoutes from "./routes/search.routes.js";
import statisticsRoutes from "./routes/statistics.routes.js";

import rateLimit from "express-rate-limit";

import userRoutes from "./routes/user.routes.js";
const app = express();

app.use(express.json({ limit: "10kb" }));

app.get("/", (req, res) => {
  return res.status(200).json({
    message: "Lost & Found API is running.",
  });
});

const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 100, // 100 requêtes par minute et par IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many requests, please try again later.",
      retryable: true,
    },
  },
});

app.use("/api/v1", limiter);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/post", postRoutes);
app.use("/api/v1/match", matchRoutes);
app.use("/api/v1/restitution", restitutionRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/report", reportRoutes);
app.use("/api/v1/moderation", moderationRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/posts/search", searchRoutes);
app.use("/api/v1/statistics", statisticsRoutes);

if (process.env.NODE_ENV !== "production") {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(spec));
  app.get("/api-docs.json", (req, res) => res.json(spec));
}
// Error handler (must be last)
app.use(errorHandler);

export default app;
