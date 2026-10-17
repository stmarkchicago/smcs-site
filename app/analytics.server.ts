/**
 * Measurement (punch list §3 "Search and measurement", directive §13.6): page views and two
 * events only, counted server-side in Azure Application Insights. No cookie is set, no script
 * identifies the visitor, no retargeting, no cross-site tracking.
 *
 * Without APPLICATIONINSIGHTS_CONNECTION_STRING nothing is recorded.
 */
import { randomUUID } from "node:crypto";
import type { TelemetryClient } from "applicationinsights";

/** The two events the school allows (the FACTS form itself is on another site and reports its own submissions). */
export const EVENTS = {
  "inquiry-form-opened": "A visitor opened the FACTS inquiry form",
  "visit-requested": "A visitor chose Request a Visit",
} as const;
export type EventName = keyof typeof EVENTS;

// server.js and the server bundle each hold a copy of this module, so the client lives on globalThis.
const g = globalThis as unknown as { __smcsAnalytics?: { client: TelemetryClient | null; ready: Promise<void> | null } };
const state = (g.__smcsAnalytics ??= { client: null, ready: null });

export function initAnalytics(): Promise<void> {
  if (state.ready) return state.ready;
  state.ready = (async () => {
    const connectionString = process.env.APPLICATIONINSIGHTS_CONNECTION_STRING;
    if (!connectionString) return;
    const appInsights = (await import("applicationinsights")).default;
    appInsights
      .setup(connectionString)
      .setAutoCollectRequests(false) // page views are counted explicitly, below
      .setAutoCollectDependencies(true)
      .setAutoCollectExceptions(true)
      .setAutoCollectPerformance(true, false)
      .setAutoCollectConsole(false)
      .setSendLiveMetrics(false)
      .start();
    const client = appInsights.defaultClient;
    client.config.samplingPercentage = 100;
    client.context.tags[client.context.keys.cloudRole] = "stmark-site";
    state.client = client;
  })();
  return state.ready;
}

export function isEventName(name: unknown): name is EventName {
  return typeof name === "string" && name in EVENTS;
}

/** A page view: the address only, never who asked for it. */
export function trackPageView(path: string) {
  state.client?.trackPageView({ id: randomUUID(), name: path, url: path });
}

export function trackEvent(name: EventName, page?: string) {
  state.client?.trackEvent({ name, properties: page ? { page } : undefined });
}

export function analyticsEnabled(): boolean {
  return state.client !== null;
}
