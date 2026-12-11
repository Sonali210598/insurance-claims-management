
const mongoose = require("mongoose");
const Claim = require("../model/Claim");
const InsuranceProduct = require("../model/InsuranceProduct");


const getBaseFilter = (req) => {
    const filter = {};
  
    if (req.user.role !== "SUPER_ADMIN") {
      filter.organizationId = new mongoose.Types.ObjectId(
        req.organizationId
      );
    } else if (req.query.organizationId) {
      if (!mongoose.isValidObjectId(req.query.organizationId)) {
        throw new Error("Invalid organizationId");
      }
  
      filter.organizationId = new mongoose.Types.ObjectId(
        req.query.organizationId
      );
    }
  
    if (req.query.productId) {
      if (!mongoose.isValidObjectId(req.query.productId)) {
        throw new Error("Invalid productId");
      }
  
      filter.productId = new mongoose.Types.ObjectId(
        req.query.productId
      );
    }
  
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
  
      if (req.query.from) {
        const from = new Date(req.query.from);
  
        if (Number.isNaN(from.getTime())) {
          throw new Error("Invalid from date");
        }
  
        filter.createdAt.$gte = from;
      }
  
      if (req.query.to) {
        const to = new Date(req.query.to);
  
        if (Number.isNaN(to.getTime())) {
          throw new Error("Invalid to date");
        }
  
        to.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = to;
      }
  
      if (
        filter.createdAt.$gte &&
        filter.createdAt.$lte &&
        filter.createdAt.$gte > filter.createdAt.$lte
      ) {
        throw new Error("From date cannot be after to date");
      }
    }
  
    return filter;
  };
  
// Customers should see only their own claims
const getUserFilter = (req, filter) => {
  if (req.user.role === "CUSTOMER") {
    return {
      ...filter,
      customerId: req.user._id,
    };
  }

  if (
    req.user.role === "CLAIMS_OFFICER" ||
    req.user.role === "REVIEWER"
  ) {
    return {
      ...filter,
      assignedTo: req.user._id,
    };
  }

  return filter;
};

// 1. Dashboard overview
exports.getOverview = async (req, res) => {
  try {
    const baseFilter = getUserFilter(
      req,
      getBaseFilter(req)
    );

    const [overview] = await Claim.aggregate([
      { $match: baseFilter },

      {
        $group: {
          _id: null,

          totalClaims: { $sum: 1 },

          draftClaims: {
            $sum: {
              $cond: [{ $eq: ["$status", "DRAFT"] }, 1, 0],
            },
          },

          submittedClaims: {
            $sum: {
              $cond: [{ $eq: ["$status", "SUBMITTED"] }, 1, 0],
            },
          },

          underReviewClaims: {
            $sum: {
              $cond: [{ $eq: ["$status", "UNDER_REVIEW"] }, 1, 0],
            },
          },

          infoRequestedClaims: {
            $sum: {
              $cond: [{ $eq: ["$status", "INFO_REQUESTED"] }, 1, 0],
            },
          },

          approvedClaims: {
            $sum: {
              $cond: [{ $eq: ["$status", "APPROVED"] }, 1, 0],
            },
          },

          rejectedClaims: {
            $sum: {
              $cond: [{ $eq: ["$status", "REJECTED"] }, 1, 0],
            },
          },

          totalRequestedAmount: {
            $sum: "$requestedAmount",
          },

          totalApprovedAmount: {
            $sum: "$approvedAmount",
          },

          averageProcessingTimeHours: {
            $avg: {
              $cond: [
                {
                  $and: [
                    { $ne: ["$completedAt", null] },
                    { $ne: ["$submittedAt", null] },
                  ],
                },
                {
                  $divide: [
                    {
                      $subtract: [
                        "$completedAt",
                        "$submittedAt",
                      ],
                    },
                    1000 * 60 * 60,
                  ],
                },
                null,
              ],
            },
          },
        },
      },

      {
        $project: {
          _id: 0,
          totalClaims: 1,
          draftClaims: 1,
          submittedClaims: 1,
          underReviewClaims: 1,
          infoRequestedClaims: 1,
          approvedClaims: 1,
          rejectedClaims: 1,
          totalRequestedAmount: 1,
          totalApprovedAmount: 1,
          averageProcessingTimeHours: {
            $round: [
              { $ifNull: ["$averageProcessingTimeHours", 0] },
              2,
            ],
          },
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      data: overview || {
        totalClaims: 0,
        draftClaims: 0,
        submittedClaims: 0,
        underReviewClaims: 0,
        infoRequestedClaims: 0,
        approvedClaims: 0,
        rejectedClaims: 0,
        totalRequestedAmount: 0,
        totalApprovedAmount: 0,
        averageProcessingTimeHours: 0,
      },
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// 2. Daily claim trends
exports.getClaimTrends = async (req, res) => {
  try {
    const filter = getUserFilter(
      req,
      getBaseFilter(req)
    );

    const trends = await Claim.aggregate([
      { $match: filter },

      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
            },
          },
          totalClaims: { $sum: 1 },
          approvedClaims: {
            $sum: {
              $cond: [{ $eq: ["$status", "APPROVED"] }, 1, 0],
            },
          },
          rejectedClaims: {
            $sum: {
              $cond: [{ $eq: ["$status", "REJECTED"] }, 1, 0],
            },
          },
        },
      },

      { $sort: { _id: 1 } },

      {
        $project: {
          _id: 0,
          date: "$_id",
          totalClaims: 1,
          approvedClaims: 1,
          rejectedClaims: 1,
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      data: trends,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// 3. Product-wise statistics
exports.getProductStatistics = async (req, res) => {
  try {
    const filter = getUserFilter(
      req,
      getBaseFilter(req)
    );

    const statistics = await Claim.aggregate([
      { $match: filter },

      {
        $group: {
          _id: "$productId",
          totalClaims: { $sum: 1 },
          approvedClaims: {
            $sum: {
              $cond: [{ $eq: ["$status", "APPROVED"] }, 1, 0],
            },
          },
          rejectedClaims: {
            $sum: {
              $cond: [{ $eq: ["$status", "REJECTED"] }, 1, 0],
            },
          },
          requestedAmount: { $sum: "$requestedAmount" },
          approvedAmount: { $sum: "$approvedAmount" },
        },
      },

      {
        $lookup: {
          from: "insuranceproducts",
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },

      {
        $unwind: {
          path: "$product",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $project: {
          _id: 0,
          productId: "$_id",
          productName: "$product.name",
          totalClaims: 1,
          approvedClaims: 1,
          rejectedClaims: 1,
          requestedAmount: 1,
          approvedAmount: 1,
        },
      },

      { $sort: { totalClaims: -1 } },
    ]);

    return res.status(200).json({
      success: true,
      data: statistics,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// 4. Upcoming and overdue claims
exports.getClaimDeadlines = async (req, res) => {
  try {
    const filter = getUserFilter(
      req,
      getBaseFilter(req)
    );

    const now = new Date();
    const nextSevenDays = new Date(
      now.getTime() + 7 * 24 * 60 * 60 * 1000
    );

    const deadlines = await Claim.find({
      ...filter,
      status: { $in: ["SUBMITTED", "UNDER_REVIEW"] },
      dueAt: { $ne: null },
    })
      .populate("customerId", "name email")
      .populate("assignedTo", "name email role")
      .populate("productId", "name")
      .sort({ dueAt: 1 });

    const overdue = [];
    const approaching = [];

    deadlines.forEach((claim) => {
      if (claim.dueAt < now) {
        overdue.push(claim);
      } else if (claim.dueAt <= nextSevenDays) {
        approaching.push(claim);
      }
    });

    return res.status(200).json({
      success: true,
      data: {
        overdue,
        approaching,
      },
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// 5. Filtered and paginated claims report
exports.getClaimsReport = async (req, res) => {
  try {
    const filter = getUserFilter(
      req,
      getBaseFilter(req)
    );

    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(
      Math.max(Number(req.query.limit) || 10, 1),
      100
    );

    const allowedStatuses = [
      "DRAFT",
      "SUBMITTED",
      "UNDER_REVIEW",
      "INFO_REQUESTED",
      "APPROVED",
      "REJECTED",
    ];

    if (
      req.query.status &&
      !allowedStatuses.includes(req.query.status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid claim status",
      });
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const [claims, total] = await Promise.all([
      Claim.find(filter)
        .populate("customerId", "name email")
        .populate("productId", "name type")
        .populate("assignedTo", "name email role")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      Claim.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: claims,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
