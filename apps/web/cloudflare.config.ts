import {
  bindings,
  defineConfig,
  exports as workerExports,
  triggers,
} from "cf/config";

import * as entrypoint from "./entry/worker.ts" with { type: "cf-worker" };
import { loadEnv } from "./scripts/load-env.ts";

function required(name: string, mode?: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    const envFile = mode ? `.env.${mode}` : ".env";
    throw new Error(
      `Missing ${name}. Add it to apps/web/${envFile}, or define it in the GitHub Actions repository variables.`,
    );
  }
  return value;
}

function optional(name: string, fallback: string): string {
  return process.env[name]?.trim() || fallback;
}

export default defineConfig(({ mode }) => {
  loadEnv(mode);

  const workerName = optional("WORKER_NAME", "wereto");
  const queueName = optional("WEREAD_SYNC_QUEUE_NAME", "wereto-sync");
  const d1DatabaseName = optional("D1_DATABASE_NAME", "wereto");
  const d1DatabaseId = required("D1_DATABASE_ID", mode);
  const kvNamespaceId = required("KV_NAMESPACE_ID", mode);

  return {
    worker: {
      name: workerName,
      entrypoint,
      compatibilityDate: "2026-05-17",
      compatibilityFlags: ["nodejs_compat"],

      observability: {
        enabled: true,
        logs: {
          enabled: true,
          invocationLogs: false,
        },
      },

      env: {
        DB: bindings.d1({
          name: d1DatabaseName,
          id: d1DatabaseId,
        }),
        KV: bindings.kv({
          id: kvNamespaceId,
        }),
        WEREAD_SYNC_QUEUE: bindings.queue({ name: queueName }),
        WEREAD_RATE_LIMITER: bindings.durableObject({
          worker: workerName,
          exportName: "WereadRateLimiter",
        }),
        WEREAD_SYNC_STATE: bindings.durableObject({
          worker: workerName,
          exportName: "SyncRunStateObject",
        }),
      },

      triggers: [
        triggers.scheduled({ schedule: "*/5 * * * *" }),
        triggers.scheduled({ schedule: "0 20 * * *" }),
        triggers.queue({
          name: queueName,
          maxBatchSize: 1,
          maxBatchTimeout: 1,
          maxRetries: 3,
          maxConcurrency: 10,
          retryDelay: 15,
        }),
      ],

      exports: {
        WereadRateLimiter: workerExports.durableObject({ storage: "sqlite" }),
        SyncRunStateObject: workerExports.durableObject({ storage: "sqlite" }),
      },
    },
  };
});
