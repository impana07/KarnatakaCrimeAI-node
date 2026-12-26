const fs = require('fs');
const path = require('path');
const express = require('express');

const config = require('../config');
const { User, Officer, PoliceStation, Complaint, Evidence, StatusHistory, nextId } = require('../models');
const { roleRequired, startSession } = require('../middleware/auth');
const evidenceUpload = require('../middleware/upload');
const { hashPassword } = require('../utils/password');
const { httpError, str, groupBy, todayString, isValidDate, findUserByEmail, verifyLogin } = require('../utils/helpers');

const router = express.Router();
const { STATUSES, ACTIVE_STATUSES, PRIORITIES, CRIME_TYPES, UPLOAD_DIR } = config;

// ---------------------------------------------------------------- login / register
router.get('/login', (req, res) => res.render('citizen_login'));

router.post('/login', async (req, res) => {
  const user = await findUserByEmail(req.body.email);
  if (user && (user.role || 'citizen') === 'citizen' && await verifyLogin(user, str(req.body.password))) {
    await startSession(req, user);
    req.flash('success', `Welcome back, ${user.user_name}!`);
    return res.redirect('/citizen');
  }
  req.flash('danger', 'Invalid email or password, or the account is inactive.');
  res.redirect('/citizen/login');
});

router.post('/register', async (req, res) => {
  const userName = str(req.body.user_name);
  const email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const address = str(req.body.address);
  const dob = str(req.body.date_of_birth);

  if (!userName || !email || !address || !isValidDate(dob)) throw httpError(400);
  if (password.length < 6) {
    req.flash('danger', 'Password must be at least 6 characters.');
    return res.redirect('/citizen/login');
  }

  try {
    const user = await User.create({
      user_id: await nextId('users'),
      user_name: userName,
      email,
      password: await hashPassword(password),
      address,
      date_of_birth: dob,
      status: 'Active',
      role: 'citizen',
    });
    await startSession(req, user);
    req.flash('success', 'Account created and logged in!');
    res.redirect('/citizen');
  } catch (err) {
    if (err.code !== 11000) throw err;            // 11000 = duplicate key (email already used)
    req.flash('danger', 'This email is already registered. Please log in.');
    res.redirect('/citizen/login');
  }
});

// ---------------------------------------------------------------- dashboard
router.get('/', roleRequired('citizen'), async (req, res) => {
  const [stations, officers] = await Promise.all([
    PoliceStation.find({}).sort({ station_id: 1 }).lean(),
    Officer.find({}).lean(),
  ]);
  const stationById = Object.fromEntries(stations.map((s) => [s.station_id, s]));
  const officerById = Object.fromEntries(officers.map((o) => [o.officer_id, o]));

  const complaints = await Complaint.find({ user_id: req.session.userId }).sort({ complaint_id: -1 }).lean();
  const ids = complaints.map((c) => c.complaint_id);
  const [historyList, fileList] = await Promise.all([
    StatusHistory.find({ complaint_id: { $in: ids } }).sort({ updated_at: 1 }).lean(),
    Evidence.find({ complaint_id: { $in: ids } }).lean(),
  ]);
  const history = groupBy(historyList, 'complaint_id');
  const files = groupBy(fileList, 'complaint_id');

  // MongoDB has no JOIN, so attach the related names ourselves
  for (const c of complaints) {
    const officer = officerById[c.officer_id] || {};
    c.officer_name = officer.name;
    c.officer_rank = officer.officer_rank;
    c.station_name = (stationById[c.station_id] || {}).name;
    c.timeline = history[c.complaint_id] || [];
    c.files = files[c.complaint_id] || [];
    c.step = Math.max(STATUSES.indexOf(c.status), 0);
  }

  res.render('citizen_dashboard', {
    complaints, stations,
    statuses: STATUSES, priorities: PRIORITIES, crimeTypes: CRIME_TYPES,
    today: todayString(),
  });
});

// ---------------------------------------------------------------- file a complaint
router.post('/complaint', roleRequired('citizen'), evidenceUpload, async (req, res) => {
  const crimeType = str(req.body.crime_producttype);
  const priority = str(req.body.priority);
  const description = str(req.body.description);
  const location = str(req.body.location);
  const dateText = str(req.body.date);
  const stationId = Number(str(req.body.station_id));

  if (!CRIME_TYPES.includes(crimeType) || !PRIORITIES.includes(priority) || !description || !location
      || !isValidDate(dateText) || !Number.isInteger(stationId)) {
    throw httpError(400);
  }
  if (!(await PoliceStation.exists({ station_id: stationId }))) throw httpError(400);
  if (dateText > todayString()) {
    req.flash('danger', 'The incident date cannot be in the future.');
    return res.redirect('/citizen');
  }

  // Auto-assign the officer with the fewest ACTIVE cases (officers with none count too)
  const officers = await Officer.find({}).lean();
  if (!officers.length) {
    req.flash('danger', 'No officers are set up yet. Run: npm run seed');
    return res.redirect('/citizen');
  }
  const load = new Map(officers.map((o) => [o.officer_id, 0]));
  const counts = await Complaint.aggregate([
    { $match: { status: { $in: ACTIVE_STATUSES } } },
    { $group: { _id: '$officer_id', n: { $sum: 1 } } },
  ]);
  for (const row of counts) if (load.has(row._id)) load.set(row._id, row.n);
  const officerId = [...load.entries()].sort((a, b) => a[1] - b[1] || a[0] - b[0])[0][0];

  const complaintId = await nextId('complaints');
  const now = new Date();
  await Complaint.create({
    complaint_id: complaintId,
    crime_producttype: crimeType,
    description, location,
    date: dateText,
    priority,
    status: 'Pending',
    findings: null,
    user_id: req.session.userId,
    officer_id: officerId,
    station_id: stationId,
    created_at: now,
  });
  await StatusHistory.create({
    history_id: await nextId('status_history'),
    complaint_id: complaintId,
    status: 'Pending',
    note: 'Complaint filed',
    updated_at: now,
  });

  if (req.file) {
    const extension = path.extname(req.file.originalname).toLowerCase();
    const safeName = path.basename(req.file.originalname, extension).replace(/[^A-Za-z0-9._-]/g, '_') || 'evidence';
    const storedName = `${complaintId}_${safeName}${extension}`;
    await fs.promises.writeFile(path.join(UPLOAD_DIR, storedName), req.file.buffer);
    await Evidence.create({
      evidence_id: await nextId('evidence'),
      complaint_id: complaintId,
      file_type: req.file.mimetype,
      file_name: storedName,
      original_name: req.file.originalname,
      uploaded_at: now,
    });
  }

  req.flash('success', `Complaint #${complaintId} filed successfully! You can track it below.`);
  res.redirect('/citizen');
});

module.exports = router;
