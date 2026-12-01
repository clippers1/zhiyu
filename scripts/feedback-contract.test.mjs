import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  FEEDBACK_STATUS_LABELS,
  FEEDBACK_STATUSES,
  feedbackStatusLabel,
} from "../src/services/feedback-status.js";

test("frontend feedback status labels match backend Payload enum 1:1", async () => {
  const src = await readFile("backend/src/feedback-collections.ts", "utf8");
  const statusFieldMatch = src.match(/name:\s*'status'[\s\S]*?options:\s*\[([\s\S]*?)\]/);
  assert.ok(statusFieldMatch, "Could not locate feedback status options in backend/src/feedback-collections.ts");

  const backendStatuses = [...statusFieldMatch[1].matchAll(/value:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.ok(backendStatuses.length >= 4, "Expected at least 4 backend feedback statuses");

  assert.deepEqual(
    [...FEEDBACK_STATUSES].sort(),
    [...backendStatuses].sort(),
    `Frontend statuses ${JSON.stringify(FEEDBACK_STATUSES)} must match backend ${JSON.stringify(backendStatuses)}`,
  );

  for (const status of backendStatuses) {
    const label = feedbackStatusLabel(status);
    assert.ok(label && label !== "状态待确认", `Missing non-fallback label for backend status "${status}"`);
    assert.equal(label, FEEDBACK_STATUS_LABELS[status]);
  }

  assert.equal(feedbackStatusLabel("unknown-future-status"), "状态待确认");
});
