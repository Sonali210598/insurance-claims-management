const { ApiError } = require("../utils/ApiError");

const ErrorHandler = (err, req, res, next) => {
  let error = err;

  if (!(err instanceof ApiError)) {
    const statusCode =
      error.statusCode ? 400 : 500;
    const message = error.message || "Something went wrong";
    error = new ApiError(statusCode, message, error?.errors || [], err.stack);
  }

  const response = {
    ...error,
    message: error.message,
    ...(process.env.NODE_ENV === "development" ? { stack: error.stack } : {}),
  };

  console.log(response, "response");

  return res.status(error.statusCode).json(response);
};
module.exports = ErrorHandler;
