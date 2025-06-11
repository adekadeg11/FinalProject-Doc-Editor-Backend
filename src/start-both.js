const { fork, spawn } = require('child_process');

// Start your API server
fork('./app.js'); // Adjust path if needed

// Start the Yjs websocket server via npx
const yjs = spawn('npx', ['y-websocket', '--port', '1234'], {
  stdio: 'inherit',
  shell: true
});
