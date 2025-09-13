import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, "../.env") });

import express from "express";
import cors from "cors";
import morgan from "morgan";
import valuationRouter from "./routes/valuation";

const app = express();
app.use(cors());
app.use(express.json({ limit: "4mb" }));
app.use(morgan("dev"));
app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api", valuationRouter);

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => {
  console.log(`Clearpoint Valuation API listening on http://localhost:${PORT}`);
});
