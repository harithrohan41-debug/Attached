import { Router } from "express";
import { randomUUID } from "crypto";
import { store, addLog, type EdgeDevice } from "../lib/store";
import {
  RegisterDeviceBody,
  GetDeviceParams,
  DeviceHeartbeatParams,
  DeviceHeartbeatBody,
} from "@workspace/api-zod";

const router = Router();

router.get("/devices", (_req, res) => {
  res.json(Array.from(store.devices.values()));
});

router.post("/devices", (req, res) => {
  const parsed = RegisterDeviceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "validation_error", message: parsed.error.message });
    return;
  }
  const { name, type, location } = parsed.data;
  const device: EdgeDevice = {
    id: `dev-${randomUUID().slice(0, 8)}`,
    name,
    type,
    status: "online",
    cpuUsage: 0,
    memoryUsage: 0,
    lastHeartbeat: new Date().toISOString(),
    apiKey: `ek_${name.toLowerCase().replace(/\s+/g, "_")}_${randomUUID().slice(0, 6)}`,
    location,
    inferenceCount: 0,
    registeredAt: new Date().toISOString(),
  };
  store.devices.set(device.id, device);
  addLog("info", `Device ${name} registered (${type})`, "device-registry", { deviceId: device.id });
  res.status(201).json(device);
});

router.get("/devices/:deviceId", (req, res) => {
  const { deviceId } = GetDeviceParams.parse(req.params);
  const device = store.devices.get(deviceId);
  if (!device) {
    res.status(404).json({ error: "not_found", message: `Device ${deviceId} not found` });
    return;
  }
  res.json(device);
});

router.post("/devices/:deviceId/heartbeat", (req, res) => {
  const { deviceId } = DeviceHeartbeatParams.parse(req.params);
  const device = store.devices.get(deviceId);
  if (!device) {
    res.status(404).json({ error: "not_found", message: `Device ${deviceId} not found` });
    return;
  }
  const parsed = DeviceHeartbeatBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "validation_error", message: parsed.error.message });
    return;
  }
  const { cpuUsage, memoryUsage, status } = parsed.data;
  device.cpuUsage = cpuUsage;
  device.memoryUsage = memoryUsage;
  device.status = status;
  device.lastHeartbeat = new Date().toISOString();

  if (cpuUsage > 85 || memoryUsage > 85) {
    addLog("warn", `Device ${device.name} high resource usage — CPU: ${cpuUsage}%, MEM: ${memoryUsage}%`, "health-monitor", { deviceId });
  }

  const pendingModelUpdate = !!store.models.size && !device.modelVersion;
  res.json({
    acknowledged: true,
    pendingModelUpdate,
    modelVersion: device.modelVersion,
  });
});

export default router;
