import assert from "node:assert/strict";
import test from "node:test";
import { expiredJobRetentionDays, purgeExpiredJobs } from "../services/jobs/jobCleanup.service.js";

const now = new Date("2027-01-20T00:00:00Z");
const daysAgo = (days) => new Date(now.getTime() - days * 86_400_000);
const oldJob = (id, extra = {}) => ({
  _id: id, status: "expired", expiresAt: daysAgo(20), importedAt: daysAgo(60), lastSeenAt: daysAgo(21),
  overrideFields: [], applicationCount: 0, ...extra,
});

// Just enough of MongoDB's matching for the operators the cleanup uses.
const matches = (doc, filter) => Object.entries(filter).every(([key, want]) => {
  if (key === "$and") return want.every((part) => matches(doc, part));
  const value = doc[key] ?? null;
  if (want === null || typeof want !== "object") return value === want;
  return Object.entries(want).every(([op, arg]) => {
    if (op === "$ne") return Array.isArray(value) ? !value.includes(arg) : value !== arg;
    if (op === "$lt") return value !== null && value < arg;
    if (op === "$not") return !(value !== null && value > arg.$gt);
    if (op === "$in") return arg.includes(value);
    if (op === "$nin") return !arg.includes(value);
    throw new Error(`Unsupported operator ${op}`);
  });
});

const setup = (docs, { applied = [], saved = [] } = {}) => {
  const store = [...docs]; const calls = { deletes: 0 };
  return {
    store, calls,
    options: {
      now, retentionDays: 14,
      ApplicationModel: { distinct: async () => applied }, SavedJobModel: { distinct: async () => saved },
      JobModel: {
        find: (filter) => ({ select: () => ({ limit: (n) => ({ lean: async () => store.filter((doc) => matches(doc, filter)).slice(0, n) }) }) }),
        deleteMany: async (filter) => {
          calls.deletes += 1; const before = store.length;
          for (let i = store.length - 1; i >= 0; i -= 1) if (matches(store[i], filter)) store.splice(i, 1);
          return { deletedCount: before - store.length };
        },
      },
    },
  };
};

test.beforeEach((t) => { t.mock.method(console, "log", () => {}); });

test("deletes only imported jobs that expired before the retention period", async () => {
  const { store, options } = setup([
    oldJob("old"),
    oldJob("recent", { expiresAt: daysAgo(5) }),
    oldJob("no-date", { expiresAt: null }),
    oldJob("published", { status: "published" }),
    oldJob("archived", { status: "archived" }),
    oldJob("manual", { importedAt: null, lastSeenAt: null }),
    oldJob("still-listed", { lastSeenAt: daysAgo(1) }),
    oldJob("admin-status", { overrideFields: ["status"] }),
  ]);
  assert.deepEqual(await purgeExpiredJobs(options), { deleted: 1 });
  assert.deepEqual(store.map((job) => job._id), ["recent", "no-date", "published", "archived", "manual", "still-listed", "admin-status"]);
});

test("keeps jobs that someone applied to or saved", async () => {
  const { store, options } = setup(
    [oldJob("applied"), oldJob("saved"), oldJob("counted", { applicationCount: 2 }), oldJob("unused")],
    { applied: ["applied"], saved: ["saved"] },
  );
  assert.deepEqual(await purgeExpiredJobs(options), { deleted: 1 });
  assert.deepEqual(store.map((job) => job._id), ["applied", "saved", "counted"]);
});

test("works through a backlog in batches and stops at the batch limit", async () => {
  const docs = Array.from({ length: 7 }, (_, i) => oldJob(`job-${i}`));
  const all = setup(docs);
  assert.deepEqual(await purgeExpiredJobs({ ...all.options, batchSize: 3 }), { deleted: 7 });
  const capped = setup(docs);
  assert.deepEqual(await purgeExpiredJobs({ ...capped.options, batchSize: 3, maxBatches: 2 }), { deleted: 6 });
});

test("a retention of 0 disables the cleanup", async () => {
  const { store, calls, options } = setup([oldJob("old")]);
  assert.deepEqual(await purgeExpiredJobs({ ...options, retentionDays: 0 }), { deleted: 0 });
  assert.equal(store.length, 1); assert.equal(calls.deletes, 0);
});

test("unreadable retention settings fall back to 14 days instead of deleting sooner", () => {
  assert.equal(expiredJobRetentionDays(undefined), 14);
  assert.equal(expiredJobRetentionDays(""), 14);
  assert.equal(expiredJobRetentionDays("abc"), 14);
  assert.equal(expiredJobRetentionDays("-3"), 14);
  assert.equal(expiredJobRetentionDays("0"), 0);
  assert.equal(expiredJobRetentionDays("30"), 30);
});
