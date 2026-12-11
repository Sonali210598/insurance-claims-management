
const mongoose = require("mongoose");

const Claim = require("../model/Claim");
const InsuranceProduct = require("../model/InsuranceProduct");
const Form = require("../model/Form");
const Workflow = require("../model/Workflow");
const User = require("../model/User");
const createAuditLog = require("../utils/auditLogger");

const {
  createNotification,
} = require("../utils/notificationService");

const {
  validateSubmission,
} = require("../utils/formEngine");

const {
  getApplicableStages,
} = require("../utils/workflowEngine");

// Generate a readable unique claim number
const generateClaimNumber = () => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const random = Math.floor(100000 + Math.random() * 900000);

  return `CLM-${date}-${random}`;
};

// Find an active user for the workflow stage
const findStageAssignee = async (organizationId, role) => {
  return User.findOne({
    organizationId,
    role,
    isActive: true,
  }).sort({ createdAt: 1 });
};

// Check whether the logged-in user can access a claim
const checkClaimAccess = (claim, user) => {
  if (!claim || !user) return false;

  if (user.role === "SUPER_ADMIN") return true;

  if (
    String(claim.organizationId) !==
    String(user.organizationId)
  ) {
    return false;
  }

  if (user.role === "CUSTOMER") {
    return (
      String(claim.customerId) === String(user._id)
    );
  }

  return true;
};

// Add an entry to claim history
const addHistory = (claim, action, user, comment = "") => {
  claim.history.push({
    action,
    performedBy: user._id,
    role: user.role,
    comment,
    performedAt: new Date(),
  });

  claim.lastActionBy = user._id;
  claim.lastActionAt = new Date();
};

// 1. Create a claim draft
exports.createClaim = async (req, res) => {
  try {
    const { productId } = req.body;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Valid productId is required",
      });
    }

    const organizationId = req.organizationId;

    const product = await InsuranceProduct.findOne({
      _id: productId,
      organizationId,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Insurance product not found",
      });
    }

    const form = await Form.findOne({
      productId,
      organizationId,
      status: "PUBLISHED",
    }).sort({ version: -1 });

    const workflow = await Workflow.findOne({
      productId,
      organizationId,
      status: "PUBLISHED",
    }).sort({ version: -1 });

    if (!form || !workflow) {
      return res.status(400).json({
        success: false,
        message: "Published form or workflow is not available",
      });
    }

    const claim = await Claim.create({
      claimNumber: generateClaimNumber(),
      organizationId,
      customerId: req.user._id,
      productId,
      formId: form._id,
      workflowId: workflow._id,

      formVersion: form.version,
      workflowVersion: workflow.version,

      // Preserve the exact versions used by this claim
      formSnapshot: form.toObject(),
      workflowSnapshot: workflow.toObject(),

      claimData: {},
      requestedAmount: 0,
      status: "DRAFT",
      currentStage: 0,
      history: [],
    });

    addHistory(claim, "CLAIM_DRAFT_CREATED", req.user);
    await claim.save();
    await createAuditLog({
        req,
        action: "CLAIM_DRAFT_CREATED",
        entityType: "CLAIM",
        entityId: claim._id,
        claimId: claim._id,
        newValue: {
          status: claim.status,
          claimNumber: claim.claimNumber,
        },
        description: "Customer created a claim draft",
      });

    return res.status(201).json({
      success: true,
      message: "Claim draft created successfully",
      data: claim,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



// 2. Get claims with pagination and filters
exports.getClaims = async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(
      Math.max(Number(req.query.limit) || 10, 1),
      100
    );

    const filter = {};

    if (req.user.role === "SUPER_ADMIN") {
      if (req.query.organizationId) {
        filter.organizationId = req.query.organizationId;
      }
    } else {
      filter.organizationId = req.organizationId;
    }

    // Customers can only see their own claims
    if (req.user.role === "CUSTOMER") {
      filter.customerId = req.user._id;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    if (req.query.productId) {
      filter.productId = req.query.productId;
    }

    if (req.query.search) {
      filter.claimNumber = {
        $regex: req.query.search,
        $options: "i",
      };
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
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 3. Get single claim details
exports.getClaimById = async (req, res) => {
  try {
    const claim = await Claim.findOne({
      _id: req.params.id,
      ...(req.user.role === "SUPER_ADMIN"
        ? {}
        : { organizationId: req.organizationId }),
    })
      .populate("customerId", "name email phone")
      .populate("productId", "name type")
      .populate("assignedTo", "name email role")
      .populate("history.performedBy", "name email role");

    if (!checkClaimAccess(claim, req.user)) {
      return res.status(404).json({
        success: false,
        message: "Claim not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: claim,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Validate claim data against its saved form version
const validateClaimData = (claim, values) => {
  const fields = claim.formSnapshot.fields || [];

  return validateSubmission(fields, values);
};

// 4. Submit a draft claim
exports.submitClaim = async (req, res) => {
  try {
    const { claimData } = req.body;

    if (
      !claimData ||
      typeof claimData !== "object" ||
      Array.isArray(claimData)
    ) {
      return res.status(400).json({
        success: false,
        message: "claimData must be an object",
      });
    }

    const claim = await Claim.findOne({
      _id: req.params.id,
      organizationId: req.organizationId,
      customerId: req.user._id,
    });

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: "Claim not found",
      });
    }

    if (!["DRAFT", "INFO_REQUESTED"].includes(claim.status)) {
      return res.status(400).json({
        success: false,
        message: "Only draft or information-requested claims can be submitted",
      });
    }

    const validation = validateClaimData(claim, claimData);

    if (!validation.valid) {
      return res.status(422).json({
        success: false,
        message: "Claim form validation failed",
        errors: validation.errors,
      });
    }

    const finalValues = validation.values;

    const requestedAmount = Number(finalValues.requestedAmount);

    if (
      !Number.isFinite(requestedAmount) ||
      requestedAmount <= 0
    ) {
      return res.status(422).json({
        success: false,
        message: "A valid requestedAmount is required",
      });
    }

    // Check the product coverage limit
    const product = await InsuranceProduct.findOne({
      _id: claim.productId,
      organizationId: claim.organizationId,
      isActive: true,
    });

    if (!product) {
      return res.status(400).json({
        success: false,
        message: "The associated insurance product is unavailable",
      });
    }

    if (requestedAmount > product.coverageLimit) {
      return res.status(422).json({
        success: false,
        message: `Requested amount cannot exceed coverage limit of ${product.coverageLimit}`,
      });
    }

    // Evaluate stages using the saved workflow snapshot
    const workflowStages = claim.workflowSnapshot.stages || [];

    const applicableStages = getApplicableStages(
      workflowStages,
      {
        ...finalValues,
        requestedAmount,
      }
    );

    if (!applicableStages.length) {
      return res.status(400).json({
        success: false,
        message: "No applicable workflow stages found",
      });
    }

    const firstStage = applicableStages[0];

    const assignee = await findStageAssignee(
      claim.organizationId,
      firstStage.assignedRole
    );

    if (!assignee) {
      return res.status(400).json({
        success: false,
        message: `No active user found for role ${firstStage.assignedRole}`,
      });
    }

    claim.claimData = finalValues;
    claim.requestedAmount = requestedAmount;
    claim.applicableStages = applicableStages;
    claim.currentStage = 0;
    claim.assignedTo = assignee._id;
    claim.status = "UNDER_REVIEW";
    claim.submittedAt = new Date();
    claim.dueAt = new Date(
      Date.now() +
        (claim.workflowSnapshot.slaHours || 48) * 60 * 60 * 1000
    );
    claim.requestedInfo = "";

    addHistory(
      claim,
      "CLAIM_SUBMITTED",
      req.user,
      "Claim submitted for review"
    );

    await claim.save();
    await createAuditLog({
        req,
        action: "CLAIM_SUBMITTED",
        entityType: "CLAIM",
        entityId: claim._id,
        claimId: claim._id,
        newValue: {
          status: claim.status,
          requestedAmount: claim.requestedAmount,
          assignedTo: claim.assignedTo,
        },
        description: "Customer submitted an insurance claim",
      });
      
      await createNotification({
        organizationId: claim.organizationId,
        userId: assignee._id,
        claimId: claim._id,
        title: "New Claim Assigned",
        message: `Claim ${claim.claimNumber} has been assigned to you.`,
        type: "CLAIM_ASSIGNED",
      });

    return res.status(200).json({
      success: true,
      message: "Claim submitted successfully",
      data: claim,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 5. Officer / Reviewer actions
exports.performClaimAction = async (req, res) => {
  try {
    const { action, comment, approvedAmount } = req.body;

    const allowedActions = [
      "APPROVE",
      "REJECT",
      "REQUEST_INFO",
    ];

    if (!allowedActions.includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Invalid claim action",
      });
    }

    const claim = await Claim.findOne({
      _id: req.params.id,
      organizationId: req.organizationId,
    });

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: "Claim not found",
      });
    }

    if (claim.status !== "UNDER_REVIEW") {
      return res.status(400).json({
        success: false,
        message: "Claim is not currently under review",
      });
    }

    // Only the currently assigned user can take action
    if (String(claim.assignedTo) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this claim",
      });
    }

    const currentStage =
      claim.applicableStages[claim.currentStage];

    if (!currentStage) {
      return res.status(400).json({
        success: false,
        message: "Current workflow stage not found",
      });
    }

    if (currentStage.assignedRole !== req.user.role) {
      return res.status(403).json({
        success: false,
        message: "Your role is not authorized for this stage",
      });
    }

    if (action === "REJECT") {
      if (!comment || !String(comment).trim()) {
        return res.status(400).json({
          success: false,
          message: "Rejection reason is required",
        });
      }

      claim.status = "REJECTED";
      claim.rejectionReason = String(comment).trim();
      claim.completedAt = new Date();
      claim.assignedTo = null;

      addHistory(
        claim,
        "CLAIM_REJECTED",
        req.user,
        String(comment).trim()
      );
    }

    if (action === "REQUEST_INFO") {
      if (!comment || !String(comment).trim()) {
        return res.status(400).json({
          success: false,
          message: "Please specify what information is required",
        });
      }

      claim.status = "INFO_REQUESTED";
      claim.requestedInfo = String(comment).trim();

      // Customer must provide the requested information
      claim.assignedTo = claim.customerId;

      addHistory(
        claim,
        "INFORMATION_REQUESTED",
        req.user,
        String(comment).trim()
      );
    }

    if (action === "APPROVE") {
      if (approvedAmount !== undefined) {
        const amount = Number(approvedAmount);

        if (
          !Number.isFinite(amount) ||
          amount <= 0 ||
          amount > claim.requestedAmount
        ) {
          return res.status(400).json({
            success: false,
            message: "Approved amount must be greater than 0 and cannot exceed requested amount",
          });
        }
      }

      addHistory(
        claim,
        "STAGE_APPROVED",
        req.user,
        comment || "Stage approved"
      );

      const nextStageIndex = claim.currentStage + 1;

      if (nextStageIndex >= claim.applicableStages.length) {
        // All required stages are completed
        claim.status = "APPROVED";
        claim.approvedAmount =
          approvedAmount !== undefined
            ? Number(approvedAmount)
            : claim.requestedAmount;

        claim.completedAt = new Date();
        claim.assignedTo = null;

        addHistory(
          claim,
          "CLAIM_APPROVED",
          req.user,
          "All approval stages completed"
        );
      } else {
        const nextStage =
          claim.applicableStages[nextStageIndex];

        const nextAssignee = await findStageAssignee(
          claim.organizationId,
          nextStage.assignedRole
        );

        if (!nextAssignee) {
          return res.status(400).json({
            success: false,
            message: `No active user found for role ${nextStage.assignedRole}`,
          });
        }

        claim.currentStage = nextStageIndex;
        claim.assignedTo = nextAssignee._id;

        addHistory(
          claim,
          "CLAIM_FORWARDED",
          req.user,
          `Forwarded to ${nextStage.name}`
        );
      }
    }

    await claim.save();
    await createAuditLog({
        req,
        action: `CLAIM_${action}`,
        entityType: "CLAIM",
        entityId: claim._id,
        claimId: claim._id,
        oldValue: {
          status: "UNDER_REVIEW",
        },
        newValue: {
          status: claim.status,
          approvedAmount: claim.approvedAmount,
          assignedTo: claim.assignedTo,
        },
        description: comment || `Claim action: ${action}`,
      });

      if (action === "APPROVE") {
        if (claim.status === "APPROVED") {
          await createNotification({
            organizationId: claim.organizationId,
            userId: claim.customerId,
            claimId: claim._id,
            title: "Claim Approved",
            message: `Your claim ${claim.claimNumber} has been approved.`,
            type: "CLAIM_APPROVED",
          });
        } else {
          await createNotification({
            organizationId: claim.organizationId,
            userId: claim.assignedTo,
            claimId: claim._id,
            title: "Claim Assigned",
            message: `Claim ${claim.claimNumber} is waiting for your review.`,
            type: "CLAIM_ASSIGNED",
          });
        }
      }
      
      if (action === "REJECT") {
        await createNotification({
          organizationId: claim.organizationId,
          userId: claim.customerId,
          claimId: claim._id,
          title: "Claim Rejected",
          message: `Your claim ${claim.claimNumber} has been rejected.`,
          type: "CLAIM_REJECTED",
        });
      }
      
      if (action === "REQUEST_INFO") {
        await createNotification({
          organizationId: claim.organizationId,
          userId: claim.customerId,
          claimId: claim._id,
          title: "Additional Information Required",
          message: `Please provide additional information for claim ${claim.claimNumber}.`,
          type: "INFO_REQUESTED",
        });
      }


    return res.status(200).json({
      success: true,
      message: `Claim action ${action} completed successfully`,
      data: claim,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 6. Customer responds to an information request
exports.respondToInfoRequest = async (req, res) => {
  try {
    const { claimData } = req.body;

    if (
      !claimData ||
      typeof claimData !== "object" ||
      Array.isArray(claimData)
    ) {
      return res.status(400).json({
        success: false,
        message: "claimData must be an object",
      });
    }

    const claim = await Claim.findOne({
      _id: req.params.id,
      organizationId: req.organizationId,
      customerId: req.user._id,
      status: "INFO_REQUESTED",
    });

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: "Information-requested claim not found",
      });
    }

    const mergedValues = {
      ...claim.claimData,
      ...claimData,
    };

    const validation = validateClaimData(
      claim,
      mergedValues
    );

    if (!validation.valid) {
      return res.status(422).json({
        success: false,
        message: "Claim form validation failed",
        errors: validation.errors,
      });
    }

    const currentStage =
      claim.applicableStages[claim.currentStage];

    if (!currentStage) {
      return res.status(400).json({
        success: false,
        message: "Current workflow stage not found",
      });
    }

    const assignee = await findStageAssignee(
      claim.organizationId,
      currentStage.assignedRole
    );

    if (!assignee) {
      return res.status(400).json({
        success: false,
        message: `No active user found for role ${currentStage.assignedRole}`,
      });
    }

    claim.claimData = validation.values;
    claim.assignedTo = assignee._id;
    claim.status = "UNDER_REVIEW";
    claim.requestedInfo = "";

    addHistory(
      claim,
      "INFORMATION_PROVIDED",
      req.user,
      "Customer provided the requested information"
    );

    await claim.save();
    await createAuditLog({
        req,
        action: "INFORMATION_PROVIDED",
        entityType: "CLAIM",
        entityId: claim._id,
        claimId: claim._id,
        description: "Customer provided requested information",
      });
      
      await createNotification({
        organizationId: claim.organizationId,
        userId: assignee._id,
        claimId: claim._id,
        title: "Claim Information Updated",
        message: `Customer has provided additional information for ${claim.claimNumber}.`,
        type: "INFORMATION_PROVIDED",
      });

    return res.status(200).json({
      success: true,
      message: "Information submitted successfully",
      data: claim,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



// Save or update claim draft
exports.saveClaimDraft = async (req, res) => {
  try {
    const { claimData } = req.body;

    if (
      !claimData ||
      typeof claimData !== "object" ||
      Array.isArray(claimData)
    ) {
      return res.status(400).json({
        success: false,
        message: "claimData must be an object",
      });
    }

    const claim = await Claim.findOne({
      _id: req.params.id,
      organizationId: req.organizationId,
      customerId: req.user._id,
      status: "DRAFT",
    });

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: "Draft claim not found",
      });
    }

    // Allow only fields defined in the saved form snapshot
    const allowedFields = new Set(
      (claim.formSnapshot.fields || []).map((field) => field.name)
    );

    const safeValues = {};

    for (const [key, value] of Object.entries(claimData)) {
      if (!allowedFields.has(key)) {
        return res.status(400).json({
          success: false,
          message: `Unknown form field: ${key}`,
        });
      }

      safeValues[key] = value;
    }

    claim.claimData = {
      ...(claim.claimData || {}),
      ...safeValues,
    };

    const amount = Number(claim.claimData.requestedAmount);

    claim.requestedAmount =
      Number.isFinite(amount) && amount > 0 ? amount : 0;

    addHistory(
      claim,
      "CLAIM_DRAFT_UPDATED",
      req.user,
      "Customer saved claim draft"
    );

    await claim.save();

    await createAuditLog({
      req,
      action: "CLAIM_DRAFT_UPDATED",
      entityType: "CLAIM",
      entityId: claim._id,
      claimId: claim._id,
      newValue: {
        status: claim.status,
        claimData: safeValues,
      },
      description: "Customer updated claim draft",
    });

    return res.status(200).json({
      success: true,
      message: "Claim draft saved successfully",
      data: claim,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
