import Job from "../../models/Job.js";
import JobApplication from "../../models/JobApplication.js";
import SavedJob from "../../models/SavedJob.js";

const DAY_MS = 86_400_000;
const BATCH_SIZE = 500;
const MAX_BATCHES = 40;

/** Days an expired job is kept. 0 disables the cleanup; anything unreadable falls back to 14. */
export function expiredJobRetentionDays(value = process.env.JOB_EXPIRED_RETENTION_DAYS) {
  if (value === undefined || String(value).trim() === "") return 14;
  const days = Number(value);
  return Number.isFinite(days) && days >= 0 ? days : 14;
}

export function purgeableJobFilter(cutoff, keepIds = []) {
  return {
    status: "expired",
    expiresAt: { $ne: null, $lt: cutoff },
    // Only imported jobs, and only once their source has stopped listing them: a job that is still
    // listed would be imported again on the next sync.
    importedAt: { $ne: null },
    lastSeenAt: { $ne: null, $lt: cutoff },
    // An admin set this status by hand.
    overrideFields: { $ne: "status" },
    applicationCount: { $not: { $gt: 0 } },
    _id: { $nin: keepIds },
  };
}

/**
 * Permanently deletes imported jobs that expired more than the retention period ago, except jobs that
 * someone applied to or saved. Deletes still work on a database that is over its storage quota.
 */
export async function purgeExpiredJobs({
  JobModel = Job, ApplicationModel = JobApplication, SavedJobModel = SavedJob,
  retentionDays = expiredJobRetentionDays(), now = new Date(), batchSize = BATCH_SIZE, maxBatches = MAX_BATCHES,
} = {}) {
  if (!(retentionDays > 0)) return { deleted: 0 };
  const cutoff = new Date(now.getTime() - retentionDays * DAY_MS);
  let deleted = 0;
  for (let batch = 0; batch < maxBatches; batch += 1) {
    // Read again for each batch, so a job applied to or saved meanwhile is kept.
    const [applied, saved] = await Promise.all([ApplicationModel.distinct("job"), SavedJobModel.distinct("job")]);
    const filter = purgeableJobFilter(cutoff, [...applied, ...saved]);
    const jobs = await JobModel.find(filter).select("_id").limit(batchSize).lean();
    if (!jobs.length) break;
    const result = await JobModel.deleteMany({ $and: [filter, { _id: { $in: jobs.map((job) => job._id) } }] });
    deleted += result.deletedCount || 0;
    if (jobs.length < batchSize) break;
  }
  if (deleted) console.log(`[JOBS] deleted ${deleted} jobs that expired more than ${retentionDays} days ago`);
  return { deleted };
}
