import { Router } from "express";
import { store } from "../lib/store";
import { ListLogsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/logs", (req, res) => {
  const params = ListLogsQueryParams.parse(req.query);
  const limit = params.limit ?? 50;
  const level = params.level;
  let result = store.logs;
  if (level) {
    result = result.filter((l) => l.level === level);
  }
  res.json(result.slice(0, limit));
});

export default router;
