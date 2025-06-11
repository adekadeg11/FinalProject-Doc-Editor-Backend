const { fork, spawn } = require('child_process');
const path = require('path');

// Use an absolute path relative to the current file
const appPath = path.join(__dirname, 'app.js');
fork(appPath);

// Start y-websocket server
spawn('npx', ['y-websocket', '--port', '5000'], {
  stdio: 'inherit',
  shell: true,
});
