/**
 * Runs a bookkeeping write (view counter, last-login stamp, expiry sweep) whose failure must not fail
 * the request. MongoDB can refuse writes while still serving reads, e.g. when the storage quota is full.
 * Resolves to null on failure. Never use it for a write the caller reports as saved.
 */
export async function bestEffortWrite(label, write) {
  try { return await write(); }
  catch (error) {
    console.error(`[DB] ${label} skipped:`, error.message);
    return null;
  }
}

// Fields a sign-in refreshes that the sign-in itself does not depend on.
const SIGN_IN_BOOKKEEPING = new Set(["lastLogin"]);

/**
 * Saves a user during sign-in. Account changes (new, restored, reactivated, newly linked) must persist,
 * so their errors propagate; a last-login stamp alone must not lock the person out.
 */
export async function saveSignIn(user) {
  const save = () => user.save({ validateBeforeSave: false });
  const essential = user.isNew || user.modifiedPaths().some((path) => !SIGN_IN_BOOKKEEPING.has(path));
  return essential ? save() : bestEffortWrite("last login update", save);
}
