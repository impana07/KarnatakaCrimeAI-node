const path = require('path');

module.exports = {
  PORT: process.env.PORT || 5000,

  // 127.0.0.1 (not "localhost"): on Windows, Node can try the IPv6 address ::1 first,
  // and MongoDB usually listens on IPv4 only, which gives "ECONNREFUSED ::1:27017".
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/crime_system',

  SESSION_SECRET: process.env.SESSION_SECRET || 'karnataka_crime_ai_secret_key',

  // Evidence files are kept outside /public, so they can only be opened through
  // the protected /evidence/:id route (owner citizen or assigned officer only).
  UPLOAD_DIR: path.join(__dirname, 'uploads'),
  MAX_UPLOAD_BYTES: 10 * 1024 * 1024, // 10 MB
  ALLOWED_EXTENSIONS: ['png', 'jpg', 'jpeg', 'pdf', 'txt', 'mp4', 'mp3', 'wav'],

  STATUSES: ['Pending', 'Under Investigation', 'Resolved', 'Closed'],
  ACTIVE_STATUSES: ['Pending', 'Under Investigation'],
  PRIORITIES: ['Low', 'Medium', 'High', 'Critical'],
  CRIME_TYPES: [
    'Theft / Robbery',
    'Cybercrime / Online Fraud',
    'Assault / Harassment',
    'Missing Person / Property',
    'Traffic / Hit & Run',
    'Other',
  ],
};
