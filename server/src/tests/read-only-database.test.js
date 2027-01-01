import assert from "node:assert/strict";
import test from "node:test";
import bcrypt from "bcrypt";
import User from "../models/User.js";
import Job from "../models/Job.js";
import JobEvent from "../models/JobEvent.js";
import RolePermission from "../models/RolePermission.js";
import { CommunicationSettings } from "../models/Communication.js";
import { publicTopics } from "../controllers/communications.controller.js";
import { getPublicJob, listPublicJobs } from "../controllers/job.controller.js";
import { adminSignin, signin } from "../controllers/auth.controller.js";

// A database over its storage quota serves reads and rejects every write.
const blocked = async () => { throw new Error("you are over your space quota"); };

const response = () => ({
  statusCode: 200, body: null, headersSent: false,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
  cookie() { return this; }, set() { return this; },
});
// Stands in for a Mongoose query: every chained call returns itself, awaiting it gives the value.
const query = (value) => new Proxy({}, {
  get: (_target, key, self) => (key === "then" ? (resolve) => resolve(value) : () => self),
});

test.beforeEach((t) => { t.mock.method(console, "error", () => {}); });

test("public job list is served when the expiry sweep cannot write", async (t) => {
  const job = { _id: "6aa163118f790fde33e2d545", title: "Engineer", company: "c1", postedAt: new Date() };
  const sweep = t.mock.method(Job, "updateMany", blocked);
  t.mock.method(Job, "find", () => query([job]));
  t.mock.method(Job, "countDocuments", async () => 1);
  const res = response();
  await listPublicJobs({ query: {} }, res);
  assert.equal(sweep.mock.callCount(), 1);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.data[0].title, "Engineer");
});

test("job detail is served when the view counter cannot write", async (t) => {
  const job = new Job({ title: "Engineer", slug: "engineer", status: "published", postedAt: new Date() });
  const counter = t.mock.method(Job, "updateOne", blocked);
  t.mock.method(JobEvent, "create", blocked);
  t.mock.method(Job, "findOne", () => query(job));
  t.mock.method(Job, "find", () => query([]));
  const res = response();
  await getPublicJob({ params: { slug: "engineer" } }, res);
  assert.equal(counter.mock.callCount(), 1);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.data.job.slug, "engineer");
});

test("newsletter topics are read without writing once settings exist", async (t) => {
  t.mock.method(CommunicationSettings, "findOne", async () => ({ topics: ["React"] }));
  const upsert = t.mock.method(CommunicationSettings, "findOneAndUpdate", blocked);
  const res = response();
  await publicTopics({}, res);
  assert.deepEqual(res.body, { success: true, data: { topics: ["React"] } });
  assert.equal(upsert.mock.callCount(), 0);
});

const storedUser = async (extra = {}) => User.hydrate({
  _id: "6aa163118f790fde33e2d545", email: "reader@example.com", username: "reader", fullName: "Reader",
  password: await bcrypt.hash("correct-password", 4), status: "active", role: "admin", ...extra,
});
const signInWith = async (t, handler, user) => {
  process.env.JWT_SECRET ||= "test-secret";
  t.mock.method(User, "findOne", () => query(user));
  t.mock.method(RolePermission, "find", () => query([{ role: "admin", permissions: [] }]));
  t.mock.method(user, "save", blocked);
  const res = response();
  await handler({ body: { email: "reader@example.com", password: "correct-password" } }, res);
  return res;
};

test("reader and admin sign-in work when only the last-login stamp fails", async (t) => {
  assert.equal((await signInWith(t, signin, await storedUser())).statusCode, 200);
  t.mock.restoreAll();
  t.mock.method(console, "error", () => {});
  assert.equal((await signInWith(t, adminSignin, await storedUser())).statusCode, 200);
});

test("reactivating an account still fails loudly when it cannot be saved", async (t) => {
  assert.equal((await signInWith(t, signin, await storedUser({ status: "deactivated" }))).statusCode, 500);
});
