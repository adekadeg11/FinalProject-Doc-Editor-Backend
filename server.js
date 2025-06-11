require('dotenv').config();
const connectDB = require('./src/config/db');
const app = require('./src/app');
const http = require('http');

connectDB();
const PORT = process.env.PORT || 4000;

// Create HTTP server with Express app
const server = http.createServer(app);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT}`);
});
