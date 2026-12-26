const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const hashPassword = (plain) => bcrypt.hash(plain, 10);

// Passwords hashed by the Python/Flask version look like "pbkdf2:sha256:600000$salt$hexhash".
function checkWerkzeugPbkdf2(stored, password) {
  try {
    const [method, salt, hash] = stored.split('$');
    const [, algorithm, iterations] = method.split(':');
    const expected = Buffer.from(hash, 'hex');
    const actual = crypto.pbkdf2Sync(password, salt, parseInt(iterations, 10), expected.length, algorithm);
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch (err) {
    return false;
  }
}

const sha256 = (text) => crypto.createHash('sha256').update(text).digest();

// Returns { ok, upgrade }. upgrade = true means the stored password is in an old format
// and should be re-saved as a bcrypt hash now that we know the real password.
async function checkPassword(stored, password) {
  if (typeof stored !== 'string' || !stored) return { ok: false, upgrade: false };

  if (stored.startsWith('$2')) {                       // bcrypt (made by this Node app)
    return { ok: await bcrypt.compare(password, stored), upgrade: false };
  }
  if (stored.startsWith('pbkdf2:')) {                  // made by the Flask version
    const ok = checkWerkzeugPbkdf2(stored, password);
    return { ok, upgrade: ok };
  }
  if (stored.startsWith('scrypt:')) {                  // not supported, ask for a password reset
    return { ok: false, upgrade: false };
  }
  // Very first version of the project stored plain text
  const ok = crypto.timingSafeEqual(sha256(stored), sha256(password));
  return { ok, upgrade: ok };
}

module.exports = { hashPassword, checkPassword };
