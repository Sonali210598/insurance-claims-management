
const AuditLog = require("../model/AuditLog");

const createAuditLog = async ({
  req,
  action,
  entityType,
  entityId = null,
  claimId = null,
  oldValue = null,
  newValue = null,
  description = "",
}) => {
  try {
    return await AuditLog.create({
      organizationId:
        req.organizationId || null,

      userId: req.user._id,

      claimId,
      action,
      entityType,
      entityId,
      oldValue,
      newValue,
      description,

      ipAddress:
        req.ip ||
        req.headers["x-forwarded-for"] ||
        req.socket.remoteAddress ||
        "",
    });
  } catch (error) {
    console.error("Audit log error:", error.message);

    // Audit failure should not be silently ignored
    throw error;
  }
};

module.exports = createAuditLog;
