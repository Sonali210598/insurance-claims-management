const attachTenant = (req, res, next) => {
  if (req.user.role === "SUPER_ADMIN") {
    req.organizationId = req.headers["x-organization-id"] || null;
    return next();
  }

  if (!req.user.organizationId) {
    return res.status(400).json({
      success: false,
      message: "Organization ID is required for this request",
    });
  }

  req.organizationId = req.user.organizationId;

  next();
};

module.exports = { attachTenant };