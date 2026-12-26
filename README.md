# KarnatakaCrimeAI

A crime reporting and case tracking web application with two separate portals: one for **citizens** to report crimes and follow their cases, and one for **police officers** to manage the cases assigned to them.

Built as a mini project for **Full Stack Development** at [Your College Name].

![Citizen portal](docs/citizen-portal.png)

## Features

### Citizen portal
- Register and log in
- File a complaint with crime type, police station, date, priority and description
- Attach evidence (photo, PDF, video or audio, up to 10 MB)
- Track each complaint through four stages: **Pending, Under Investigation, Resolved, Closed**
- See the assigned officer, the officer's findings and a full progress history

### Officer portal
- Log in with an official officer account
- See **only the cases assigned to you**
- Filter cases by status using the count boxes
- Update the status and add findings (the citizen sees them)
- Open the evidence uploaded by the citizen

![Officer portal](docs/officer-portal.png)

### System
- New complaints are **automatically assigned** to the officer with the fewest active cases
- Role-based access control: each portal is blocked for the wrong role
- Passwords stored as bcrypt hashes
- Evidence files are private and open only for the complaint's owner or assigned officer

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript, EJS templates |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Authentication | express-session, bcryptjs |
| File uploads | multer |

## How it works

```
Browser  ->  Express routes + middleware  ->  Mongoose  ->  MongoDB (crime_system)
   ^                    |
   +---- EJS page ------+
```

1. The browser sends a request, for example when a citizen submits the complaint form.
2. Middleware runs first: static files, form parsing, sessions, flash messages, then role checks and file-upload checks.
3. The route reads or writes MongoDB through Mongoose models.
4. The result is rendered into an EJS template and sent back as an HTML page.

## Project structure

```
server.js            connects to MongoDB, then starts the server
app.js               creates the Express app and lists the middleware
config.js            settings (port, database address, upload rules)
seed.js              starting officers, police stations and officer logins
models/index.js      Mongoose models
middleware/
  auth.js            login session + role-based access control
  flash.js           one-time messages
  upload.js          evidence upload checks (multer)
routes/
  home.js            home page, logout
  citizen.js         citizen login, register, dashboard, file a complaint
  officer.js         officer login, dashboard, update a case
  evidence.js        protected evidence download
utils/               password hashing and helper functions
views/               EJS pages
public/css/          stylesheet
uploads/             evidence files (created automatically, not public)
```

## Getting started

### Requirements
- [Node.js](https://nodejs.org) (LTS)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community), running on the default port

### Install and run

```bash
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>
npm install
npm run seed
npm start
```

Open **http://127.0.0.1:5000**

`npm run seed` creates the officers, police stations and officer logins. It is safe to run more than once.

### Sample logins

| Role | Email | Password |
|---|---|---|
| Officer | `b101@police.local` (also `b102` to `b110`) | `Officer@123` |
| Citizen | register on the Citizen Portal | your own |

These are demo credentials for a college project. Change them before any real use.

### Settings (optional environment variables)

| Name | Default |
|---|---|
| `PORT` | `5000` |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/crime_system` |
| `SESSION_SECRET` | a built-in demo value (change it before deploying) |

### Using it from other PCs
The server listens on all network addresses. From another PC on the same network, open `http://<server-PC-IP>:5000` and allow port 5000 through the firewall.

## Database

Database name: `crime_system`

| Collection | Stores |
|---|---|
| `users` | Citizen and officer accounts (role, hashed password) |
| `officers` | Name, rank, badge number, contact |
| `police_stations` | Name, address, jurisdiction area |
| `complaints` | Type, description, location, date, priority, status, findings |
| `status_history` | Every status change with time and note |
| `evidence` | Uploaded file details linked to a complaint |
| `counters` | Running numbers used to give IDs 1, 2, 3... |

## Routes

| Route | Method | Who | Purpose |
|---|---|---|---|
| `/` | GET | everyone | Home page with the two portals |
| `/citizen/login` | GET, POST | everyone | Citizen login |
| `/citizen/register` | POST | everyone | Create a citizen account |
| `/citizen` | GET | citizen | Dashboard: my complaints and progress |
| `/citizen/complaint` | POST | citizen | File a complaint |
| `/officer/login` | GET, POST | everyone | Officer login |
| `/officer` | GET | officer | Dashboard: assigned cases |
| `/officer/update/:id` | POST | officer | Update status and findings |
| `/evidence/:id` | GET | owner or assigned officer | Open an evidence file |
| `/logout` | GET | logged in | End the session |

## Security
- Passwords are hashed with bcrypt
- Role checks protect every private page
- Officers can open and update only their own cases; citizens can see only their own complaints
- Uploads are limited to allowed file types and 10 MB
- Form input is validated on the server, and page output is escaped to prevent XSS

## Future scope
- Email or SMS notifications on status changes
- Admin role to manage officers and stations
- Crime heatmaps and trend analysis
- Cloud deployment with MongoDB Atlas
- CSRF protection and password reset

## Acknowledgements
This project is based on the original **KarnatakaCrimeAI** project by [Harshitha08ND](https://github.com/Harshitha08ND/KarnatakaCrimeAI). In this version the database was moved from MySQL to MongoDB, the backend was rebuilt in Node.js and Express, and separate citizen and officer portals with role-based access were added.

## Author
[Your Name] - [USN] - [Your College Name]
Guide: [Faculty name]
