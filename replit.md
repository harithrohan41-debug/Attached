# Workspace

## Overview

pnpm workspace monorepo using TypeScript. An Intelligent Edge Computing Framework with a full-stack dashboard for managing distributed AI inference across edge devices.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM (scaffolded, using in-memory store for edge simulation)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, TailwindCSS, Recharts

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Architecture

### Central Control Server (`artifacts/api-server`)
- `/api/devices` — register and manage edge devices
- `/api/models` — AI model registry + deployment to devices
- `/api/inference` — submit inference tasks, routes to edge or cloud based on complexity
- `/api/logs` — system event log stream
- `/api/stats/summary` — fleet-wide statistics
- `/api/stats/inference-breakdown` — edge vs cloud routing breakdown by complexity/device

### Edge Computing Simulation (`artifacts/api-server/src/lib/store.ts`)
- In-memory store simulates 3 edge devices (2 edge nodes + 1 gateway) with live health metrics
- Inference routing logic: simple tasks → edge, complex → cloud, moderate → depends on device load
- Heartbeat endpoint updates device CPU/memory/status

### Dashboard (`artifacts/edge-dashboard`)
- **Overview**: Fleet health summary, inference throughput charts, routing breakdown
- **Devices**: Fleet list with CPU/memory gauges, status badges, model version, heartbeat
- **Models**: Model registry with deploy-to-devices workflow
- **Inference Sandbox**: Submit inference tasks, see live routing decisions and execution trace
- **Logs**: Real-time event log stream with level filtering

## Inference Routing Logic

- `simple` complexity + deployed model + device not degraded → **edge**
- `complex` complexity → always **cloud**
- `moderate` complexity → **edge** if CPU < 70%, otherwise **cloud**
- Device degraded or model not deployed → **cloud** fallback
