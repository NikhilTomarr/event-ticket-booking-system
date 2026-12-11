require('dotenv').config();
const { createDatabase } = require('./db/database');
const { createApp } = require('./app');

const PORT = process.env.PORT || 5000;
const db = createDatabase();
const app = createApp(db);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});