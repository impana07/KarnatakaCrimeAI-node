const { User } = require('../models');
const { hashPassword, checkPassword } = require('./password');

const MESSAGES = {
  400: 'That request was not valid.',
  403: 'You are not allowed to do that.',
  404: 'That page does not exist.',
  500: 'Something went wrong on the server.',
  503: 'Cannot reach the database. Make sure the MongoDB service is running, then refresh.',
};

// Create an error that the error-handling middleware turns into a friendly page.
const httpError = (status) => Object.assign(new Error(MESSAGES[status] || 'Error'), { status });

// Form values arrive as strings, but an attacker can send arrays or objects instead.
// str() only accepts a real string, which also blocks NoSQL operator injection.
const str = (value) => (typeof value === 'string' ? value.trim() : '');

const groupBy = (list, key) => {
  const groups = {};
  for (const item of list) (groups[item[key]] = groups[item[key]] || []).push(item);
  return groups;
};

const todayString = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const isValidDate = (text) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) && new Date(`${text}T00:00:00Z`).toISOString().slice(0, 10) === text;

async function findUserByEmail(email) {
  const raw = str(email);
  return User.findOne({ email: { $in: [raw, raw.toLowerCase()] }, status: 'Active' }).lean();
}

// Checks the password and quietly upgrades old hash formats to bcrypt.
async function verifyLogin(user, password) {
  const { ok, upgrade } = await checkPassword(user.password, password);
  if (ok && upgrade) {
    await User.updateOne({ user_id: user.user_id }, { $set: { password: await hashPassword(password) } });
  }
  return ok;
}

module.exports = { MESSAGES, httpError, str, groupBy, todayString, isValidDate, findUserByEmail, verifyLogin };
