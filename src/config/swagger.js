const swaggerJSDoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Doc Editor API',
      version: '1.0.0',
      description: 'Secure document collaboration backend API',
    },
    servers: [
      {
        url: 'http://localhost:5000/api',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.js', './src/config/swaggerSchemas.js'], // <-- points to where JSDoc comments live
};

const swaggerSpec = swaggerJSDoc(options);
module.exports = swaggerSpec;