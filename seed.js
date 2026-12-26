// Run once:  npm run seed
// Creates the starting officers, police stations, and one login account per officer.
// Safe to run again: it will not create duplicates. Works on the same crime_system
// database that the Python/Flask version used.
const mongoose = require('mongoose');
const { MONGO_URI } = require('./config');
const { User, Officer, PoliceStation, Counter, nextId } = require('./models');
const { hashPassword } = require('./utils/password');

const OFFICER_PASSWORD = 'Officer@123'; // default password for every officer login

const OFFICERS = [
  ['Ravi Kumar', 'Inspector', 'B101', '9876543201'],
  ['Arjun Singh', 'Sub-Inspector', 'B102', '9876543202'],
  ['Meena R', 'Inspector', 'B103', '9876543203'],
  ['Kiran P', 'Constable', 'B104', '9876543204'],
  ['Suresh N', 'Inspector', 'B105', '9876543205'],
  ['Anita S', 'Sub-Inspector', 'B106', '9876543206'],
  ['Rahul K', 'Constable', 'B107', '9876543207'],
  ['Divya M', 'Inspector', 'B108', '9876543208'],
  ['Vikram T', 'Sub-Inspector', 'B109', '9876543209'],
  ['Neha G', 'Constable', 'B110', '9876543210'],
];

const STATIONS = [
  [1, 'Devaraja Police Station', 'Dhanavantri Road, Mysuru', 'Central Mysuru'],
  [2, 'Vijayanagar Police Station', 'Vijayanagar 1st Stage, Mysuru', 'West Mysuru'],
  [3, 'Kuvempunagar Police Station', 'Kuvempunagar, Mysuru', 'South Mysuru'],
];

async function seed() {
  for (const [i, [name, rank, badge, contact]] of OFFICERS.entries()) {
    await Officer.updateOne(
      { badge_number: badge },
      { $setOnInsert: { officer_id: i + 1, name, officer_rank: rank, badge_number: badge, contact_info: contact } },
      { upsert: true }
    );
  }
  for (const [stationId, name, address, area] of STATIONS) {
    await PoliceStation.updateOne(
      { station_id: stationId },
      { $setOnInsert: { station_id: stationId, name, address, jurisdiction_area: area } },
      { upsert: true }
    );
  }

  // Make the ID counters continue after the seeded rows
  await Counter.updateOne({ _id: 'officers' }, { $max: { seq: OFFICERS.length } }, { upsert: true });
  await Counter.updateOne({ _id: 'police_stations' }, { $max: { seq: STATIONS.length } }, { upsert: true });

  // One login per officer, linked to that officer's record through officer_id
  const passwordHash = await hashPassword(OFFICER_PASSWORD);
  let created = 0;
  for (const [name, rank, badge] of OFFICERS) {
    const email = `${badge.toLowerCase()}@police.local`;
    if (await User.exists({ email })) continue;
    const officer = await Officer.findOne({ badge_number: badge }).lean();
    await User.create({
      user_id: await nextId('users'),
      user_name: `${rank} ${name}`,
      email,
      password: passwordHash,
      status: 'Active',
      role: 'officer',
      officer_id: officer.officer_id,
    });
    created += 1;
  }

  console.log(`Seeded: ${await Officer.countDocuments({})} officers, `
    + `${await PoliceStation.countDocuments({})} police stations, ${created} new officer logins.`);
  console.log(`Officer login: <badge>@police.local  (for example b101@police.local)  /  password: ${OFFICER_PASSWORD}`);
}

module.exports = seed;

if (require.main === module) {
  mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 3000 })
    .then(async () => {
      // Create the unique indexes (email, badge number, IDs) if they do not exist yet
      await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
      await seed();
    })
    .catch((err) => {
      console.error('Seeding failed. Is the MongoDB service running?');
      console.error(err.message);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}
