const { fork, spawn } = require('child_process');
const path = require('path');

// Start the Express app (server.js)
const serverPath = path.join(__dirname, '..', 'server.js');
fork(serverPath);

// Start y-websocket server
spawn('npx', ['y-websocket', '--port', '1234'], {
  stdio: 'inherit',
  shell: true,
});
