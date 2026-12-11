
const mongoose = require("mongoose");
const AuditLog = require("../model/AuditLog");

exports.getAuditLogs = async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(
      Math.max(Number(req.query.limit) || 10, 1),
      100
    );

    const filter = {};

    if (req.user.role !== "SUPER_ADMIN") {
      filter.organizationId = req.organizationId;
    } else if (req.query.organizationId) {
      if (!mongoose.isValidObjectId(req.query.organizationId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid organizationId",
        });
      }

      filter.organizationId = req.query.organizationId;
    }

    if (req.query.claimId) {
      if (!mongoose.isValidObjectId(req.query.claimId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid claimId",
        });
      }

      filter.claimId = req.query.claimId;
    }

    if (req.query.action) {
      filter.action = req.query.action;
    }

    if (req.query.entityType) {
      filter.entityType = req.query.entityType;
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate("userId", "name email role")
        .populate("claimId", "claimNumber status")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      AuditLog.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: logs,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get audit history for one claim
exports.getClaimAuditLogs = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.claimId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid claimId",
      });
    }

    const filter = {
      claimId: req.params.claimId,
    };

    if (req.user.role !== "SUPER_ADMIN") {
      filter.organizationId = req.organizationId;
    }

    const logs = await AuditLog.find(filter)
      .populate("userId", "name email role")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: logs,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
