require('dotenv').config();
const connectDB = require('./src/config/db');
const app = require('./src/app');
const http = require('http');

connectDB();
const PORT = process.env.PORT || 5000;

// Create HTTP server with Express app
const server = http.createServer(app);

server.listen(8080, () => {
  console.log(`Server running on port ${8080}`);
});