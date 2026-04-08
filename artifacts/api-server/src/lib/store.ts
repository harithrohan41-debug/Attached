import { randomUUID } from "crypto";

export interface EdgeDevice {
  id: string;
  name: string;
  type: "edge" | "gateway";
  status: "online" | "offline" | "degraded";
  cpuUsage: number;
  memoryUsage: number;
  modelVersion?: string;
  lastHeartbeat: string;
  apiKey: string;
  location?: string;
  inferenceCount: number;
  registeredAt: string;
}

export interface Model {
  id: string;
  name: string;
  version: string;
  type: "classification" | "detection" | "regression" | "nlp";
  complexity: "simple" | "moderate" | "complex";
  deployedDevices: string[];
  createdAt: string;
  description?: string;
}

export interface InferenceRecord {
  id: string;
  deviceId: string;
  deviceName: string;
  modelId: string;
  modelName: string;
  routedTo: "edge" | "cloud";
  result: string;
  confidence: number;
  latencyMs: number;
  timestamp: string;
  input: string;
}

export interface LogEntry {
  id: string;
  level: "info" | "warn" | "error";
  message: string;
  source: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

const devices = new Map<string, EdgeDevice>();
const models = new Map<string, Model>();
const inferenceHistory: InferenceRecord[] = [];
const logs: LogEntry[] = [];

export function addLog(
  level: "info" | "warn" | "error",
  message: string,
  source: string,
  metadata?: Record<string, unknown>
) {
  const entry: LogEntry = {
    id: randomUUID(),
    level,
    message,
    source,
    timestamp: new Date().toISOString(),
    metadata,
  };
  logs.unshift(entry);
  if (logs.length > 500) logs.splice(500);
  return entry;
}

export const store = {
  devices,
  models,
  inferenceHistory,
  logs,
};

function seedData() {
  const now = new Date();
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();

  const device1: EdgeDevice = {
    id: "dev-001",
    name: "Edge Node Alpha",
    type: "edge",
    status: "online",
    cpuUsage: 34,
    memoryUsage: 52,
    modelVersion: "v2.1.0",
    lastHeartbeat: ago(8000),
    apiKey: "ek_alpha_xk29fh",
    location: "Rack A, Zone 1",
    inferenceCount: 142,
    registeredAt: ago(3600000 * 72),
  };

  const device2: EdgeDevice = {
    id: "dev-002",
    name: "Edge Node Beta",
    type: "edge",
    status: "online",
    cpuUsage: 61,
    memoryUsage: 74,
    modelVersion: "v2.1.0",
    lastHeartbeat: ago(3000),
    apiKey: "ek_beta_9a3njq",
    location: "Rack B, Zone 2",
    inferenceCount: 87,
    registeredAt: ago(3600000 * 48),
  };

  const device3: EdgeDevice = {
    id: "dev-003",
    name: "Gateway Node Gamma",
    type: "gateway",
    status: "degraded",
    cpuUsage: 88,
    memoryUsage: 91,
    modelVersion: "v1.9.2",
    lastHeartbeat: ago(25000),
    apiKey: "ek_gamma_7bcd12",
    location: "Core Switch, Zone 3",
    inferenceCount: 61,
    registeredAt: ago(3600000 * 96),
  };

  devices.set(device1.id, device1);
  devices.set(device2.id, device2);
  devices.set(device3.id, device3);

  const model1: Model = {
    id: "mdl-001",
    name: "SentimentClassifier",
    version: "v2.1.0",
    type: "nlp",
    complexity: "simple",
    deployedDevices: ["dev-001", "dev-002", "dev-003"],
    createdAt: ago(3600000 * 100),
    description: "Lightweight rule-based sentiment analysis for IoT messages",
  };

  const model2: Model = {
    id: "mdl-002",
    name: "AnomalyDetector",
    version: "v1.4.3",
    type: "detection",
    complexity: "moderate",
    deployedDevices: ["dev-001", "dev-002"],
    createdAt: ago(3600000 * 50),
    description: "Statistical anomaly detection for sensor streams",
  };

  const model3: Model = {
    id: "mdl-003",
    name: "ImageClassifier",
    version: "v3.0.1",
    type: "classification",
    complexity: "complex",
    deployedDevices: ["dev-001"],
    createdAt: ago(3600000 * 20),
    description: "Deep CNN for object classification — cloud-routed for complex inputs",
  };

  models.set(model1.id, model1);
  models.set(model2.id, model2);
  models.set(model3.id, model3);

  const deviceList = [device1, device2, device3];
  const modelList = [model1, model2, model3];
  const routeChoices = ["edge", "cloud"] as const;
  const results = ["positive", "negative", "neutral", "anomaly_detected", "normal", "class_A", "class_B", "class_C"];

  for (let i = 0; i < 40; i++) {
    const dev = deviceList[i % 3];
    const mdl = modelList[i % 3];
    const routed = mdl.complexity === "complex" ? "cloud" : i % 4 === 0 ? "cloud" : "edge";
    const rec: InferenceRecord = {
      id: `inf-${String(i).padStart(4, "0")}`,
      deviceId: dev.id,
      deviceName: dev.name,
      modelId: mdl.id,
      modelName: mdl.name,
      routedTo: routed,
      result: results[i % results.length],
      confidence: 0.6 + Math.random() * 0.38,
      latencyMs: routed === "edge" ? 5 + Math.random() * 20 : 80 + Math.random() * 120,
      timestamp: ago(i * 60000 + Math.random() * 30000),
      input: `sensor_data_packet_${i}`,
    };
    inferenceHistory.push(rec);
  }
  inferenceHistory.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  addLog("info", "System initialized — 3 edge devices registered", "system");
  addLog("info", "Model SentimentClassifier v2.1.0 deployed to all devices", "model-manager");
  addLog("warn", "Gateway Node Gamma CPU usage exceeded 85%", "health-monitor");
  addLog("info", "AnomalyDetector v1.4.3 deployed to Edge Node Alpha, Beta", "model-manager");
  addLog("error", "Heartbeat timeout for dev-003 — marking as degraded", "health-monitor");
  addLog("info", "ImageClassifier complex inference routed to cloud", "inference-router");
  addLog("info", "Edge Node Beta registered heartbeat", "health-monitor");
}

seedData();
