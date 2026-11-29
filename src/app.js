import express from "express";
import errorHandler from "./middlewares/errorHandler.js";
import authRoutes from "./routes/auth.routes.js";
import postRoutes from "./routes/post.routes.js";
import matchRoutes from "./routes/match.routes.js";
import restitutionRoutes from "./routes/restitution.routes.js";

const app = express();

app.use(express.json({ limit: "10kb" }));

app.get("/", (req, res) => {
  return res.status(200).json({
    message: "Lost & Found API is running.",
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/post", postRoutes);
app.use("/api/match", matchRoutes);
app.use("/api/restitution", restitutionRoutes);

// Error handler (must remain last)
app.use(errorHandler);

export default app;
