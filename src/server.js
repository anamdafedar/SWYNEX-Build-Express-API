// src/server.js
const app = require('./app');

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Listings API running at http://localhost:${PORT}`);
  console.log('Demo keys (send in the x-api-key header): demo-reader-key (read), demo-admin-key (read + write)');
});
