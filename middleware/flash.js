// Flash messages: a note saved in the session on one request and shown on the next page.
// (This replaces Flask's flash(), so we do not need an extra package.)
module.exports = function flash(req, res, next) {
  req.flash = (category, message) => {
    req.session.flash = req.session.flash || [];
    req.session.flash.push({ category, message });
  };

  // Only touch the session when there is something to show, so visitors who
  // are not logged in do not get a session (and a cookie) on every page view.
  const pending = req.session.flash;
  res.locals.messages = pending || [];
  if (pending) delete req.session.flash;
  next();
};
