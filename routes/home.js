const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  if (req.session.role === 'citizen') return res.redirect('/citizen');
  if (req.session.role === 'officer') return res.redirect('/officer');
  res.render('home');
});

router.get('/logout', (req, res, next) => {
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.flash('info', 'Logged out successfully.');
    res.redirect('/');
  });
});

module.exports = router;
