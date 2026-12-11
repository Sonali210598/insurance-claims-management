require('dotenv').config();
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
const ErrorHandler = require('./src/middleware/errorHandler')
require('./src/database/mongodb');
const cors = require('cors');
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");
var indexRouter = require('./src/routes/index');
const authRoutes = require("./src/routes/authRoutes");
const productRoutes = require('./src/routes/productRoutes');
const formRoutes = require("./src/routes/formRoutes");
const workflowRoutes = require("./src/routes/workflowRoutes");
const claimRoutes = require("./src/routes/claimRoutes");
const documentRoutes = require("./src/routes/documentRoutes");
const dashboardRoutes = require("./src/routes/dashboardRoutes");
const auditRoutes = require("./src/routes/auditRoutes");
const notificationRoutes = require("./src/routes/notificationRoutes");
const organizationRoutes = require("./src/routes/organizationRoutes");
const userRoutes = require("./src/routes/userRoutes");



var app = express();

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(cors());
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/', indexRouter);
app.use("/api/users", userRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use("/api/forms", formRoutes);
app.use("/api/workflows", workflowRoutes);
app.use("/api/claims", claimRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/audit-logs", auditRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/organizations", organizationRoutes);
// error handler
app.use(ErrorHandler);
app.use((err, req, res, next) => {
    if (err instanceof require("multer").MulterError) {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }
  
    if (
      err.message &&
      err.message.includes("Only PDF")
    ) {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }
  
    console.error(err);
  
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  });
module.exports = app;
