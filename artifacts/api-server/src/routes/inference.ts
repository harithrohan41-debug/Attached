import { Router } from "express";
import { randomUUID } from "crypto";
import { store, addLog, type InferenceRecord } from "../lib/store";
import { RunInferenceBody, ListInferenceHistoryQueryParams } from "@workspace/api-zod";

const router = Router();

const EDGE_RESULTS: Record<string, string[]> = {
  classification: ["class_A", "class_B", "class_C", "class_D"],
  detection: ["normal", "anomaly_detected", "threshold_exceeded", "stable"],
  regression: ["0.82", "1.34", "2.11", "0.47"],
  nlp: ["positive", "negative", "neutral", "mixed"],
};

function simulateEdgeInference(type: string): { result: string; confidence: number; latencyMs: number } {
  const opts = EDGE_RESULTS[type] ?? ["result_ok"];
  const result = opts[Math.floor(Math.random() * opts.length)];
  return {
    result,
    confidence: parseFloat((0.65 + Math.random() * 0.33).toFixed(3)),
    latencyMs: parseFloat((5 + Math.random() * 25).toFixed(1)),
  };
}

function simulateCloudInference(type: string): { result: string; confidence: number; latencyMs: number } {
  const opts = EDGE_RESULTS[type] ?? ["result_ok"];
  const result = opts[Math.floor(Math.random() * opts.length)];
  return {
    result,
    confidence: parseFloat((0.82 + Math.random() * 0.17).toFixed(3)),
    latencyMs: parseFloat((80 + Math.random() * 150).toFixed(1)),
  };
}

router.post("/inference", (req, res) => {
  const parsed = RunInferenceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "validation_error", message: parsed.error.message });
    return;
  }
  const { deviceId, modelId, input, complexityHint } = parsed.data;
  const device = store.devices.get(deviceId);
  const model = store.models.get(modelId);

  if (!device) {
    res.status(404).json({ error: "not_found", message: `Device ${deviceId} not found` });
    return;
  }
  if (!model) {
    res.status(404).json({ error: "not_found", message: `Model ${modelId} not found` });
    return;
  }

  const effectiveComplexity = complexityHint ?? model.complexity;
  const deviceDeployed = model.deployedDevices.includes(deviceId);
  const deviceDegraded = device.status === "degraded";

  let routedTo: "edge" | "cloud";
  if (effectiveComplexity === "complex" || deviceDegraded || !deviceDeployed) {
    routedTo = "cloud";
  } else if (effectiveComplexity === "simple") {
    routedTo = "edge";
  } else {
    routedTo = device.cpuUsage > 70 ? "cloud" : "edge";
  }

  const inferResult = routedTo === "edge"
    ? simulateEdgeInference(model.type)
    : simulateCloudInference(model.type);

  const networkDelay = routedTo === "cloud" ? 20 + Math.random() * 40 : 0;
  const totalLatency = parseFloat((inferResult.latencyMs + networkDelay).toFixed(1));

  device.inferenceCount++;
  device.cpuUsage = Math.min(99, device.cpuUsage + 1 + Math.random() * 3);

  const record: InferenceRecord = {
    id: `inf-${randomUUID().slice(0, 8)}`,
    deviceId,
    deviceName: device.name,
    modelId,
    modelName: model.name,
    routedTo,
    result: inferResult.result,
    confidence: inferResult.confidence,
    latencyMs: totalLatency,
    timestamp: new Date().toISOString(),
    input,
  };

  store.inferenceHistory.unshift(record);
  if (store.inferenceHistory.length > 200) store.inferenceHistory.splice(200);

  addLog(
    "info",
    `Inference routed to ${routedTo.toUpperCase()} — device: ${device.name}, model: ${model.name}, result: ${inferResult.result}`,
    "inference-router",
    { deviceId, modelId, routedTo, latencyMs: totalLatency }
  );

  res.json({
    id: record.id,
    deviceId,
    modelId,
    routedTo,
    result: inferResult.result,
    confidence: inferResult.confidence,
    latencyMs: totalLatency,
    timestamp: record.timestamp,
  });
});

router.get("/inference/history", (req, res) => {
  const params = ListInferenceHistoryQueryParams.parse(req.query);
  const limit = params.limit ?? 20;
  res.json(store.inferenceHistory.slice(0, limit));
});

export default router;
