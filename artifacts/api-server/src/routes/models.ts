import { Router } from "express";
import { randomUUID } from "crypto";
import { store, addLog, type Model } from "../lib/store";
import {
  CreateModelBody,
  DeployModelParams,
  DeployModelBody,
} from "@workspace/api-zod";

const router = Router();

router.get("/models", (_req, res) => {
  res.json(Array.from(store.models.values()));
});

router.post("/models", (req, res) => {
  const parsed = CreateModelBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "validation_error", message: parsed.error.message });
    return;
  }
  const { name, version, type, complexity, description } = parsed.data;
  const model: Model = {
    id: `mdl-${randomUUID().slice(0, 8)}`,
    name,
    version,
    type,
    complexity,
    deployedDevices: [],
    createdAt: new Date().toISOString(),
    description,
  };
  store.models.set(model.id, model);
  addLog("info", `Model ${name} ${version} created (${complexity} complexity)`, "model-manager", { modelId: model.id });
  res.status(201).json(model);
});

router.post("/models/:modelId/deploy", (req, res) => {
  const { modelId } = DeployModelParams.parse(req.params);
  const model = store.models.get(modelId);
  if (!model) {
    res.status(404).json({ error: "not_found", message: `Model ${modelId} not found` });
    return;
  }
  const parsed = DeployModelBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "validation_error", message: parsed.error.message });
    return;
  }
  const { deviceIds } = parsed.data;
  const targetIds = deviceIds.length === 0 ? Array.from(store.devices.keys()) : deviceIds;

  for (const devId of targetIds) {
    const dev = store.devices.get(devId);
    if (dev) {
      dev.modelVersion = model.version;
      if (!model.deployedDevices.includes(devId)) {
        model.deployedDevices.push(devId);
      }
    }
  }

  const targetNames = targetIds.map(id => store.devices.get(id)?.name ?? id).join(", ");
  addLog("info", `Model ${model.name} ${model.version} deployed to: ${targetNames}`, "model-manager", { modelId, targetIds });

  res.json({ modelId, deployedTo: targetIds, success: true });
});

export default router;
