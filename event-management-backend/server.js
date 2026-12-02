const app = require('./src/app');
const dotenv = require('dotenv');
const { startExpiryJob } = require('./src/jobs/reservationExpiry');

dotenv.config();

const PORT = process.env.PORT || 5000;

startExpiryJob();

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
