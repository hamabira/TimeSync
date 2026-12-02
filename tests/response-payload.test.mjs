import assert from "node:assert/strict";
import test from "node:test";
import flightClient from "next/dist/compiled/react-server-dom-webpack/client.edge.js";

import nextConfig from "../next.config.ts";
import { MAX_RESPONSE_SLOTS } from "../src/lib/limits.ts";

test("the Server Action body limit admits a full response with a 20-character name", async () => {
  const slots = Array.from({ length: MAX_RESPONSE_SLOTS }, (_, i) => ({
    date: `2026-12-${String(1 + Math.floor(i / 100)).padStart(2, "0")}`,
    startTime: `${String(Math.floor((i % 100) / 60)).padStart(2, "0")}:${String((i % 100) % 60).padStart(2, "0")}`,
    endTime: "11:00",
  }));
  const args = [crypto.randomUUID(), "あ".repeat(20), slots];
  const body = await flightClient.encodeReply(args);
  const size = (await new Response(body).arrayBuffer()).byteLength;
  assert.ok(size <= nextConfig.experimental.serverActions.bodySizeLimit);
});
