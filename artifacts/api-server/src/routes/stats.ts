import { Router } from "express";
import { store } from "../lib/store";

const router = Router();

router.get("/stats/summary", (_req, res) => {
  const devices = Array.from(store.devices.values());
  const onlineDevices = devices.filter((d) => d.status === "online").length;
  const offlineDevices = devices.filter((d) => d.status === "offline").length;
  const degradedDevices = devices.filter((d) => d.status === "degraded").length;
  const edgeInferences = store.inferenceHistory.filter((i) => i.routedTo === "edge").length;
  const cloudInferences = store.inferenceHistory.filter((i) => i.routedTo === "cloud").length;
  const avgLatency =
    store.inferenceHistory.length > 0
      ? store.inferenceHistory.reduce((acc, r) => acc + r.latencyMs, 0) / store.inferenceHistory.length
      : 0;
  const avgCpu = devices.length > 0 ? devices.reduce((acc, d) => acc + d.cpuUsage, 0) / devices.length : 0;
  const avgMem = devices.length > 0 ? devices.reduce((acc, d) => acc + d.memoryUsage, 0) / devices.length : 0;

  res.json({
    totalDevices: devices.length,
    onlineDevices,
    offlineDevices,
    degradedDevices,
    totalModels: store.models.size,
    totalInferences: store.inferenceHistory.length,
    edgeInferences,
    cloudInferences,
    avgLatencyMs: parseFloat(avgLatency.toFixed(1)),
    avgCpuUsage: parseFloat(avgCpu.toFixed(1)),
    avgMemoryUsage: parseFloat(avgMem.toFixed(1)),
  });
});

router.get("/stats/inference-breakdown", (_req, res) => {
  const history = store.inferenceHistory;

  const byComplexity: { complexity: string; edge: number; cloud: number }[] = [];
  const complexityMap = new Map<string, { edge: number; cloud: number }>();
  for (const rec of history) {
    const model = store.models.get(rec.modelId);
    const complexity = model?.complexity ?? "unknown";
    const existing = complexityMap.get(complexity) ?? { edge: 0, cloud: 0 };
    if (rec.routedTo === "edge") existing.edge++;
    else existing.cloud++;
    complexityMap.set(complexity, existing);
  }
  for (const [complexity, counts] of complexityMap.entries()) {
    byComplexity.push({ complexity, ...counts });
  }

  const byDevice: { deviceId: string; deviceName: string; edge: number; cloud: number }[] = [];
  const deviceMap = new Map<string, { deviceName: string; edge: number; cloud: number }>();
  for (const rec of history) {
    const existing = deviceMap.get(rec.deviceId) ?? { deviceName: rec.deviceName, edge: 0, cloud: 0 };
    if (rec.routedTo === "edge") existing.edge++;
    else existing.cloud++;
    deviceMap.set(rec.deviceId, existing);
  }
  for (const [deviceId, data] of deviceMap.entries()) {
    byDevice.push({ deviceId, ...data });
  }

  const recentTrend: { time: string; edge: number; cloud: number }[] = [];
  const buckets = new Map<string, { edge: number; cloud: number }>();
  for (const rec of history) {
    const dt = new Date(rec.timestamp);
    const bucket = `${String(dt.getHours()).padStart(2, "0")}:${String(Math.floor(dt.getMinutes() / 10) * 10).padStart(2, "0")}`;
    const existing = buckets.get(bucket) ?? { edge: 0, cloud: 0 };
    if (rec.routedTo === "edge") existing.edge++;
    else existing.cloud++;
    buckets.set(bucket, existing);
  }
  for (const [time, counts] of [...buckets.entries()].sort()) {
    recentTrend.push({ time, ...counts });
  }

  res.json({ byComplexity, byDevice, recentTrend });
});

export default router;
