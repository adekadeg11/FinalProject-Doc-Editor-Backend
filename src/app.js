const express = require('express');
const cors = require('cors');
const swaggerUI = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
const authRoutes = require('./routes/auth.routes');
const documentRoutes = require('./routes/document.routes');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);

// Swagger docs route
app.use('/api/docs', swaggerUI.serve, swaggerUI.setup(swaggerSpec));

app.get('/', (req, res) => {
  res.send('Doc Editor API running...');
});
/* 1. Secure, decentralised storage of documents. 2. Precise tracking of document changes with branching also available. 3. Secure, encrypted storage of documents. 4. An easy-to-use interface that allows you to go back to any earlier version or commit a branch to the main document in a similar fashion to git. 5. Support for common document formats (.doc and .txt) 6. Role based access controls for more secure document storage. 7. Generic document editing features. 8. Live change tracking for documents for all users (similar to Google Docs). */

module.exports = app;