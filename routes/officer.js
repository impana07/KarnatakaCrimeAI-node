const express = require('express');

const { STATUSES } = require('../config');
const { User, Officer, PoliceStation, Complaint, Evidence, StatusHistory, nextId } = require('../models');
const { roleRequired, startSession } = require('../middleware/auth');
const { httpError, str, groupBy, findUserByEmail, verifyLogin } = require('../utils/helpers');

const router = express.Router();

// ---------------------------------------------------------------- login
router.get('/login', (req, res) => res.render('officer_login'));

router.post('/login', async (req, res) => {
  const user = await findUserByEmail(req.body.email);
  if (user && user.role === 'officer' && user.officer_id != null
      && await verifyLogin(user, str(req.body.password))) {
    await startSession(req, user);
    req.flash('success', `Welcome, ${user.user_name}.`);
    return res.redirect('/officer');
  }
  req.flash('danger', 'Invalid officer email or password.');
  res.redirect('/officer/login');
});

// ---------------------------------------------------------------- dashboard
router.get('/', roleRequired('officer'), async (req, res) => {
  const officer = (await Officer.findOne({ officer_id: req.session.officerId }).lean()) || {};

  // Only the cases assigned to THIS officer
  const allCases = await Complaint.find({ officer_id: req.session.officerId }).sort({ complaint_id: -1 }).lean();
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const c of allCases) if (c.status in counts) counts[c.status] += 1;

  const filter = str(req.query.status);
  const selected = STATUSES.includes(filter) ? filter : '';
  const cases = allCases.filter((c) => !selected || c.status === selected);

  const ids = cases.map((c) => c.complaint_id);
  const [citizenList, stations, historyList, fileList] = await Promise.all([
    User.find({ user_id: { $in: cases.map((c) => c.user_id) } }).select('user_id user_name email').lean(),
    PoliceStation.find({}).lean(),
    StatusHistory.find({ complaint_id: { $in: ids } }).sort({ updated_at: -1 }).lean(),
    Evidence.find({ complaint_id: { $in: ids } }).lean(),
  ]);
  const citizens = Object.fromEntries(citizenList.map((u) => [u.user_id, u]));
  const stationById = Object.fromEntries(stations.map((s) => [s.station_id, s]));
  const history = groupBy(historyList, 'complaint_id');
  const files = groupBy(fileList, 'complaint_id');

  for (const c of cases) {
    const citizen = citizens[c.user_id] || {};
    c.citizen_name = citizen.user_name || 'Unknown';
    c.citizen_email = citizen.email || '';
    c.station_name = (stationById[c.station_id] || {}).name;
    c.timeline = history[c.complaint_id] || [];
    c.files = files[c.complaint_id] || [];
  }

  res.render('officer_dashboard', { officer, cases, counts, total: allCases.length, selected, statuses: STATUSES });
});

// ---------------------------------------------------------------- update a case
router.post('/update/:id', roleRequired('officer'), async (req, res) => {
  const complaintId = Number(req.params.id);
  if (!Number.isInteger(complaintId)) throw httpError(404);
  const status = str(req.body.status);
  const findings = str(req.body.findings);
  if (!STATUSES.includes(status)) throw httpError(400);

  // An officer can only touch cases assigned to them
  const complaint = await Complaint.findOne({ complaint_id: complaintId, officer_id: req.session.officerId }).lean();
  if (!complaint) throw httpError(403);

  if (status === complaint.status && findings === (complaint.findings || '')) {
    req.flash('info', 'No changes to save.');
    return res.redirect(`/officer#case-${complaintId}`);
  }

  await Complaint.updateOne({ complaint_id: complaintId }, { $set: { status, findings: findings || null } });
  await StatusHistory.create({
    history_id: await nextId('status_history'),
    complaint_id: complaintId,
    status,
    note: findings || null,
    updated_at: new Date(),
  });
  req.flash('success', `Case #${complaintId} updated to ${status}.`);
  res.redirect(`/officer#case-${complaintId}`);
});

module.exports = router;
