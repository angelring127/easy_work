import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { calculateWorkItemOverflowMinutes } from "./operating-patterns";

const initialResetMigrationUrl = new URL(
  "../../../supabase/migrations/20260724054856_reset_demo_account.sql",
  import.meta.url
);
const coverageFixMigrationUrl = new URL(
  "../../../supabase/migrations/20260731230251_fix_demo_auto_assignment_coverage.sql",
  import.meta.url
);
const initialResetMigrationSql = readFileSync(initialResetMigrationUrl, "utf8");
const coverageFixMigrationSql = readFileSync(coverageFixMigrationUrl, "utf8");
const normalizedResetMigrationSql = initialResetMigrationSql.replace(/\s+/g, " ");

const workItems = [
  { name: "Opening", startMin: 480, endMin: 780 },
  { name: "Day", startMin: 600, endMin: 960 },
  { name: "Evening", startMin: 900, endMin: 1260 },
  { name: "Closing", startMin: 1020, endMin: 1260 },
] as const;

const operatingSegments = [
  { name: "Open", startMin: 480, endMin: 660, minHeadcount: 1 },
  { name: "Day", startMin: 660, endMin: 960, minHeadcount: 2 },
  { name: "Close", startMin: 1020, endMin: 1260, minHeadcount: 1 },
  { name: "Weekend", startMin: 600, endMin: 960, minHeadcount: 2 },
] as const;

test("demo operating segments are coverable by the configured work items", () => {
  for (const segment of operatingSegments) {
    const isCoverable = workItems.some(
      (workItem) =>
        calculateWorkItemOverflowMinutes(
          workItem.startMin,
          workItem.endMin,
          segment.startMin,
          segment.endMin
        ) !== null
    );

    assert.equal(isCoverable, true, `${segment.name} has no covering work item`);
  }
});

test("demo reset migrations keep the verified coverage contract", () => {
  assert.equal(coverageFixMigrationSql, initialResetMigrationSql);

  for (const workItem of workItems) {
    assert.match(
      normalizedResetMigrationSql,
      new RegExp(
        `'${workItem.name}', ${workItem.startMin}, ${workItem.endMin},`
      )
    );
  }

  for (const segment of operatingSegments) {
    assert.match(
      normalizedResetMigrationSql,
      new RegExp(
        `'${segment.name}', ${segment.startMin}, ${segment.endMin}, ${segment.minHeadcount},`
      )
    );
  }
});

test("demo evening coverage includes another shift lead", () => {
  assert.ok(
    normalizedResetMigrationSql.includes(
      "(demo_store_id, sofia_id, lead_role_id)"
    )
  );
});
