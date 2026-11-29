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

import userRoutes from "./routes/user.routes.js";
const app = express();

app.use(express.json({ limit: "10kb" }));

app.get("/", (req, res) => {
  return res.status(200).json({
    message: "Lost & Found API is running.",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/post", postRoutes);
app.use("/api/match", matchRoutes);
app.use("/api/restitution", restitutionRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/report", reportRoutes);
app.use("/api/moderation", moderationRoutes);
app.use("/api/users", userRoutes);
app.use("/api/posts/search", searchRoutes);
app.use("/api/statistics", statisticsRoutes);

if (process.env.NODE_ENV !== "production") {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(spec));
  app.get("/api-docs.json", (req, res) => res.json(spec));
}
// Error handler (must be last)
app.use(errorHandler);

export default app;
