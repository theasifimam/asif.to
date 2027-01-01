// Read-only storage report: which collections fill the database. Use it when writes start failing
// (an Atlas cluster over its storage quota keeps serving reads but rejects inserts and updates).
//
//   npm run report:db-usage
import mongoose from "mongoose";
import connectDB from "../configs/db.js";

const mb = (bytes = 0) => (bytes / 1024 / 1024).toFixed(1).padStart(9);

try {
  await connectDB();
  const { db } = mongoose.connection;
  const rows = [];
  for (const { name, type } of await db.listCollections().toArray()) {
    if (type === "view" || name.startsWith("system.")) continue;
    const [stats] = await db.collection(name).aggregate([{ $collStats: { storageStats: {} } }]).toArray();
    const { count = 0, size = 0, totalIndexSize = 0 } = stats?.storageStats || {};
    rows.push({ name, count, size, indexes: totalIndexSize, total: size + totalIndexSize });
  }
  rows.sort((a, b) => b.total - a.total);
  console.log(`${"collection".padEnd(32)}${"documents".padStart(11)}${"data MB".padStart(10)}${"index MB".padStart(10)}${"total MB".padStart(10)}`);
  for (const row of rows) console.log(`${row.name.padEnd(32)}${String(row.count).padStart(11)} ${mb(row.size)} ${mb(row.indexes)} ${mb(row.total)}`);
  console.log(`\nTotal data + indexes in this database: ${mb(rows.reduce((sum, row) => sum + row.total, 0)).trim()} MB`);
} catch (error) {
  console.error("Could not read database usage:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
