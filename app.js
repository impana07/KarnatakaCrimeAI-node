const fs = require('fs');
const path = require('path');
const express = require('express');
const session = require('express-session');

const config = require('./config');
const flash = require('./middleware/flash');
const { MESSAGES } = require('./utils/helpers');

fs.mkdirSync(config.UPLOAD_DIR, { recursive: true });

const app = express();

// View engine: EJS turns the .ejs files in /views into HTML pages (like Jinja2 in Flask)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ---- Middleware, in the order a request meets it ----
app.use('/static', express.static(path.join(__dirname, 'public'))); // css and other public files
app.use(express.urlencoded({ extended: false }));                    // reads normal form data
app.use(session({                                                    // remembers who is logged in
  secret: config.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 8 * 60 * 60 * 1000 }, // 8 hours
}));
app.use(flash);                                                      // one-time messages

// Values every page can use
app.use((req, res, next) => {
  res.locals.role = req.session.role || null;
  res.locals.userName = req.session.userName || '';
  res.locals.slug = (text) => String(text).toLowerCase().replace(/ /g, '-');
  res.locals.fmtDate = (date) => new Date(date).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true,
  });
  next();
});

// ---- Routes ----
app.use('/', require('./routes/home'));
app.use('/citizen', require('./routes/citizen'));
app.use('/officer', require('./routes/officer'));
app.use('/evidence', require('./routes/evidence'));

// ---- Error handling middleware (always last) ----
app.use((req, res) => {
  res.status(404).render('error', { code: 404, message: MESSAGES[404] });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const databaseDown = /mongo/i.test(err.name || '');
  const status = err.status || (databaseDown ? 503 : 500);
  if (status >= 500) console.error(err);
  res.status(status).render('error', { code: status, message: MESSAGES[status] || err.message });
});

module.exports = app;
