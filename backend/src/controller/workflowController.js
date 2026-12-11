const mongoose = require("mongoose");

const Workflow = require("../model/Workflow");
const InsuranceProduct = require("../model/InsuranceProduct");

const {
  validateWorkflowStages,
  getApplicableStages,
} = require("../utils/workflowEngine");

// Create Workflow
const createWorkflow = async (req, res) => {
  try {
    const {
      productId,
      name,
      description = "",
      stages,
      slaHours = 48,
    } = req.body;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Valid product ID is required",
      });
    }

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Workflow name is required",
      });
    }

    if (
      !Number.isInteger(slaHours) ||
      slaHours < 1 ||
      slaHours > 8760
    ) {
      return res.status(400).json({
        success: false,
        message: "SLA must be between 1 and 8760 hours",
      });
    }

    const product = await InsuranceProduct.findOne({
      _id: productId,
      organizationId: req.organizationId,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Active product not found",
      });
    }

    const errors = validateWorkflowStages(stages);

    if (errors.length) {
      return res.status(400).json({
        success: false,
        errors,
      });
    }

    const latestWorkflow = await Workflow.findOne({
      organizationId: req.organizationId,
      productId,
    }).sort({ version: -1 });

    const version = latestWorkflow
      ? latestWorkflow.version + 1
      : 1;

    const workflow = await Workflow.create({
      organizationId: req.organizationId,
      productId,
      name: name.trim(),
      description,
      version,
      stages,
      rules: [],
      slaHours,
      status: "DRAFT",
    });

    return res.status(201).json({
      success: true,
      message: "Workflow draft created successfully",
      workflow,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create workflow",
      error: error.message,
    });
  }
};

// Get workflows
const getWorkflows = async (req, res) => {
  try {
    const filter = {
      organizationId: req.organizationId,
    };

    if (req.query.productId) {
      if (!mongoose.isValidObjectId(req.query.productId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid product ID",
        });
      }

      filter.productId = req.query.productId;
    }

    if (req.query.status) {
      if (!["DRAFT", "PUBLISHED", "ARCHIVED"].includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid workflow status",
        });
      }

      filter.status = req.query.status;
    }

    const workflows = await Workflow.find(filter)
      .populate("productId", "name type")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: workflows.length,
      workflows,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch workflows",
      error: error.message,
    });
  }
};

// Get workflow by ID
const getWorkflowById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workflow ID",
      });
    }

    const workflow = await Workflow.findOne({
      _id: req.params.id,
      organizationId: req.organizationId,
    }).populate("productId", "name type");

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: "Workflow not found",
      });
    }

    return res.status(200).json({
      success: true,
      workflow,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch workflow",
      error: error.message,
    });
  }
};

// Update draft workflow only
const updateWorkflow = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workflow ID",
      });
    }

    const workflow = await Workflow.findOne({
      _id: req.params.id,
      organizationId: req.organizationId,
    });

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: "Workflow not found",
      });
    }

    if (workflow.status !== "DRAFT") {
      return res.status(400).json({
        success: false,
        message: "Only draft workflows can be updated",
      });
    }

    const allowedFields = [
      "name",
      "description",
      "stages",
      "slaHours",
    ];

    const updates = {};

    Object.keys(req.body).forEach((key) => {
      if (allowedFields.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    if (updates.name !== undefined && !updates.name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Workflow name cannot be empty",
      });
    }

    if (updates.stages !== undefined) {
      const errors = validateWorkflowStages(updates.stages);

      if (errors.length) {
        return res.status(400).json({
          success: false,
          errors,
        });
      }
    }

    if (
      updates.slaHours !== undefined &&
      (!Number.isInteger(updates.slaHours) ||
        updates.slaHours < 1 ||
        updates.slaHours > 8760)
    ) {
      return res.status(400).json({
        success: false,
        message: "SLA must be between 1 and 8760 hours",
      });
    }

    Object.assign(workflow, updates);
    await workflow.save();

    return res.status(200).json({
      success: true,
      message: "Workflow updated successfully",
      workflow,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update workflow",
      error: error.message,
    });
  }
};

// Publish workflow
const publishWorkflow = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workflow ID",
      });
    }

    const workflow = await Workflow.findOne({
      _id: req.params.id,
      organizationId: req.organizationId,
    });

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: "Workflow not found",
      });
    }

    if (workflow.status !== "DRAFT") {
      return res.status(400).json({
        success: false,
        message: "Only draft workflows can be published",
      });
    }

    const errors = validateWorkflowStages(workflow.stages);

    if (errors.length) {
      return res.status(400).json({
        success: false,
        errors,
      });
    }

    workflow.status = "PUBLISHED";
    workflow.publishedAt = new Date();
    workflow.publishedBy = req.user._id;

    await workflow.save();

    return res.status(200).json({
      success: true,
      message: "Workflow published successfully",
      workflow,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to publish workflow",
      error: error.message,
    });
  }
};

// Preview which stages apply to a claim
const previewWorkflow = async (req, res) => {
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

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workflow ID",
      });
    }

    const workflow = await Workflow.findOne({
      _id: req.params.id,
      organizationId: req.organizationId,
      status: { $in: ["DRAFT", "PUBLISHED"] },
    });

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: "Workflow not found",
      });
    }

    const stages = getApplicableStages(
      workflow.stages,
      claimData
    );

    return res.status(200).json({
      success: true,
      message: "Workflow preview generated",
      totalApplicableStages: stages.length,
      stages: stages.map((stage) => ({
        stageKey: stage.stageKey,
        name: stage.name,
        order: stage.order,
        assignedRole: stage.assignedRole,
        approvalType: stage.approvalType,
      })),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Workflow preview failed",
      error: error.message,
    });
  }
};

module.exports = {
  createWorkflow,
  getWorkflows,
  getWorkflowById,
  updateWorkflow,
  publishWorkflow,
  previewWorkflow,
};