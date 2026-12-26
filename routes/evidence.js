const path = require('path');
const express = require('express');

const { UPLOAD_DIR } = require('../config');
const { Evidence, Complaint } = require('../models');
const { httpError } = require('../utils/helpers');

const router = express.Router();

// Evidence files are NOT public. Only the citizen who filed the complaint
// or the officer it is assigned to can open the file.
router.get('/:id', async (req, res, next) => {
  const role = req.session.role;
  if (role !== 'citizen' && role !== 'officer') throw httpError(403);

  const evidenceId = Number(req.params.id);
  if (!Number.isInteger(evidenceId)) throw httpError(404);

  const evidence = await Evidence.findOne({ evidence_id: evidenceId }).lean();
  if (!evidence || !evidence.file_name) throw httpError(404);
  const complaint = await Complaint.findOne({ complaint_id: evidence.complaint_id }).lean();
  if (!complaint) throw httpError(404);

  const allowed = (role === 'citizen' && complaint.user_id === req.session.userId)
               || (role === 'officer' && complaint.officer_id === req.session.officerId);
  if (!allowed) throw httpError(403);

  res.set('X-Content-Type-Options', 'nosniff');
  res.sendFile(path.join(UPLOAD_DIR, path.basename(evidence.file_name)), (err) => {
    if (err && !res.headersSent) next(httpError(404));
  });
});

module.exports = router;
