const mongoose = require('mongoose');
const app = require('./app');
const { PORT, MONGO_URI } = require('./config');

mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 3000 })
  .then(() => {
    console.log('Connected to MongoDB');
    // 0.0.0.0 lets other PCs on the same network open the site at http://<this-PC-IP>:PORT
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running at http://127.0.0.1:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB. Is the MongoDB service running?');
    console.error(err.message);
    process.exit(1);
  });
