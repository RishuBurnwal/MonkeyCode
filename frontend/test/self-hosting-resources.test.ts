import assert from "node:assert/strict";
import test from "node:test";

import {
  calculateSelfHostingResources,
  MIN_INCLUDED_PARALLEL_TASKS,
  TASK_CONCURRENCY_OPTIONS,
  TASK_RESOURCE_INCREMENT,
} from "../src/utils/self-hosting-resources.ts";

test("Privatized minimum resource configuration covers 8 concurrent tasks", () => {
  const resources = calculateSelfHostingResources(8);

  assert.equal(MIN_INCLUDED_PARALLEL_TASKS, 8);
  assert.deepEqual(TASK_RESOURCE_INCREMENT, {
    cpuCores: 0.2,
    memoryGb: 1,
    diskGb: 8,
  });
  assert.deepEqual(resources.console, {
    cpuCores: 2,
    memoryGb: 4,
    diskGb: 40,
  });
  assert.deepEqual(resources.host, {
    cpuCores: 4,
    memoryGb: 16,
    diskGb: 100,
  });
});

test("After more than 8 concurrent tasks, round up according to the task increment.", () => {
  assert.deepEqual(calculateSelfHostingResources(16).host, {
    cpuCores: 6,
    memoryGb: 24,
    diskGb: 200,
  });
  assert.deepEqual(calculateSelfHostingResources(24).host, {
    cpuCores: 8,
    memoryGb: 32,
    diskGb: 300,
  });
});

test("Resource calculator provides more concurrent task options", () => {
  assert.deepEqual(TASK_CONCURRENCY_OPTIONS, [10, 20, 30, 40, 60, 80, 120, 160, 240, 320, 480, 640, 960, 1280]);
});

test("The number of concurrent tasks will be normalized to at least 1 integer", () => {
  assert.equal(calculateSelfHostingResources(0).parallelTasks, 1);
  assert.equal(calculateSelfHostingResources(9.2).parallelTasks, 10);
});
