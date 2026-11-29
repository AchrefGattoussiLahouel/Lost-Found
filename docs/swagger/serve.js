import express from "express";
import swaggerUi from "swagger-ui-express";
import spec from "./index.js";

const app = express();
const PORT = process.env.DOCS_PORT || 5001;

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(spec));
app.get("/api-docs.json", (req, res) => res.json(spec));

app.listen(PORT, () => {
  console.log(`Docs running at http://localhost:${PORT}/api-docs`);
});