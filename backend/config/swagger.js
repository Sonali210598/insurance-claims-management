
const swaggerJsdoc = require("swagger-jsdoc");
const path = require("path");

const routesPath = path.join(
  __dirname,
  "../src/routes/*.js"
);

console.log("Scanning Swagger routes:", routesPath);

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Insurance Claims Management API",
      version: "1.0.0",
      description: "Insurance Claims Management Platform API",
    },
    servers: [
      {
        url: "http://localhost:5000/api",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: [routesPath],
};

const swaggerSpec = swaggerJsdoc(options);

console.log(
  "Swagger paths found:",
  Object.keys(swaggerSpec.paths || {})
);

module.exports = swaggerSpec;
