import assert from "node:assert/strict";
import test from "node:test";
import { editedShiftTimes, shiftInputTime } from "./employee-schedule";

test("retains stored midnight when editing the start time", () => {
  const shift = { startTime: "16:00:00", endTime: "24:00:00" };
  assert.equal(shiftInputTime(shift.endTime), "00:00");
  assert.deepEqual(editedShiftTimes(shift, "17:00", "00:00"), { start_time: "17:00" });
  assert.deepEqual(editedShiftTimes(shift, "16:00", "00:00"), {});
});

test("submits only the fields changed by this editor", () => {
  const rendered = { startTime: "09:00:00", endTime: "17:00:00" };
  const concurrentlyUpdated = { start_time: "08:00", end_time: "17:00" };
  assert.deepEqual({ ...concurrentlyUpdated, ...editedShiftTimes(rendered, "09:00", "18:00") }, {
    start_time: "08:00", end_time: "18:00",
  });
});
