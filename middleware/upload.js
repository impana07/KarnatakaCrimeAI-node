// FILE UPLOAD MIDDLEWARE (multer): reads the multipart form, checks the evidence file's
// type and size, and keeps it in memory so the route can save it after the complaint
// number is known.
const path = require('path');
const multer = require('multer');
const { MAX_UPLOAD_BYTES, ALLOWED_EXTENSIONS } = require('../config');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter(req, file, cb) {
    const extension = path.extname(file.originalname).slice(1).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      return cb(Object.assign(new Error('Bad file type'), { code: 'BAD_FILE_TYPE' }));
    }
    cb(null, true);
  },
});

module.exports = function evidenceUpload(req, res, next) {
  upload.single('evidence_file')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      req.flash('danger', 'That file is too large. The limit is 10 MB.');
    } else if (err.code === 'BAD_FILE_TYPE') {
      req.flash('danger', `That file type is not allowed. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`);
    } else {
      return next(err);
    }
    res.redirect('/citizen');
  });
};
