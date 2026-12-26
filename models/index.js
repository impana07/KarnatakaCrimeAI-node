// Mongoose models. Collection names and field names are the same as the Python/Flask
// version, so this app can use the same crime_system database.
const mongoose = require('mongoose');
const { Schema } = mongoose;

const options = (collection) => ({ collection, versionKey: false });

const User = mongoose.model('User', new Schema({
  user_id: { type: Number, required: true, unique: true },
  user_name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  address: String,
  date_of_birth: String,
  status: { type: String, default: 'Active' },
  role: { type: String, default: 'citizen' }, // 'citizen' or 'officer'
  officer_id: Number,                          // only set for officer accounts
}, options('users')));

const Officer = mongoose.model('Officer', new Schema({
  officer_id: { type: Number, required: true, unique: true },
  name: { type: String, required: true },
  officer_rank: String,
  badge_number: { type: String, unique: true },
  contact_info: String,
}, options('officers')));

const PoliceStation = mongoose.model('PoliceStation', new Schema({
  station_id: { type: Number, required: true, unique: true },
  name: { type: String, required: true },
  address: String,
  jurisdiction_area: String,
}, options('police_stations')));

const Complaint = mongoose.model('Complaint', new Schema({
  complaint_id: { type: Number, required: true, unique: true },
  crime_producttype: String,
  description: String,
  location: String,
  date: String, // incident date, "YYYY-MM-DD"
  priority: { type: String, default: 'Medium' },
  status: { type: String, default: 'Pending' },
  findings: { type: String, default: null },
  user_id: { type: Number, index: true },
  officer_id: { type: Number, index: true },
  station_id: Number,
  created_at: Date,
}, options('complaints')));

const Evidence = mongoose.model('Evidence', new Schema({
  evidence_id: { type: Number, required: true, unique: true },
  complaint_id: { type: Number, index: true },
  file_type: String,
  file_name: String,     // name of the file inside the uploads folder
  original_name: String, // name the citizen's file had
  uploaded_at: Date,
}, options('evidence')));

const StatusHistory = mongoose.model('StatusHistory', new Schema({
  history_id: Number,
  complaint_id: { type: Number, index: true },
  status: String,
  note: { type: String, default: null },
  updated_at: Date,
}, options('status_history')));

// MongoDB has no AUTO_INCREMENT, so one counter document per collection hands out 1, 2, 3...
const Counter = mongoose.model('Counter', new Schema({
  _id: String,
  seq: { type: Number, default: 0 },
}, options('counters')));

async function nextId(name) {
  const doc = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  ).lean();
  return doc.seq;
}

module.exports = { User, Officer, PoliceStation, Complaint, Evidence, StatusHistory, Counter, nextId };
