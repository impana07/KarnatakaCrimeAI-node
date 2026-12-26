// AUTHORISATION MIDDLEWARE
// Runs before a route's handler. If the logged-in user does not have the right role,
// the request is redirected to that portal's login page and the handler never runs.
const roleRequired = (role) => (req, res, next) => {
  if (req.session.role === role) return next();
  req.flash('warning', `Please log in to the ${role} portal to continue.`);
  res.redirect(`/${role}/login`);
};

// AUTHENTICATION: after a correct password, create a fresh session for the user.
// regenerate() gives a new session id, which prevents "session fixation" attacks.
const startSession = (req, user) => new Promise((resolve, reject) => {
  req.session.regenerate((err) => {
    if (err) return reject(err);
    req.session.userId = user.user_id;
    req.session.userName = user.user_name;
    req.session.role = user.role || 'citizen';
    if (req.session.role === 'officer') req.session.officerId = user.officer_id;
    req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
  });
});

module.exports = { roleRequired, startSession };
