import { Hono, type ExecutionContext } from "hono";
import {
  createContext,
  createRequestHandler,
  RouterContextProvider,
} from "react-router";

import { createApp } from "../api/app";
import type { WereadSyncWorkerEnv } from "@/api/sync-worker.ts";

export const cloudflareContext = createContext<{
  env: WereadSyncWorkerEnv;
  ctx: ExecutionContext;
}>();

export const createRRApp = () => {
  const app = new Hono();

  app.route("/api", createApp());
  const requestHandler = createRequestHandler(
    () => import("virtual:react-router/server-build"),
    import.meta.env.MODE,
  );
  app.all("*", (c) => {
    const loadContext = new RouterContextProvider();
    loadContext.set(cloudflareContext, {
      env: c.env as WereadSyncWorkerEnv,
      ctx: c.executionCtx as ExecutionContext,
    });
    return requestHandler(c.req.raw, loadContext);
  });

  return app;
};
