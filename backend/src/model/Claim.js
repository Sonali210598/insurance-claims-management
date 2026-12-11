const mongoose = require("mongoose");

const claimSchema = new mongoose.Schema(
  {
    claimNumber: {
      type: String,
      required: true,
      unique: true,
    },

    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },

    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InsuranceProduct",
      required: true,
    },

    formId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Form",
      required: true,
    },

    formVersion: {
      type: Number,
      required: true,
    },

    workflowId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workflow",
      required: true,
    },

    workflowVersion: {
      type: Number,
      required: true,
    },

    // Preserve exact definitions used by this claim
    formSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },

    workflowSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },

    claimData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    requestedAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    approvedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    status: {
      type: String,
      enum: [
        "DRAFT",
        "SUBMITTED",
        "UNDER_REVIEW",
        "INFO_REQUESTED",
        "APPROVED",
        "REJECTED",
      ],
      default: "DRAFT",
      index: true,
    },

    currentStage: {
      type: Number,
      default: 0,
    },

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    submittedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    dueAt: {
      type: Date,
      default: null,
    },

    rejectionReason: {
      type: String,
      default: "",
    },

    history: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },

    applicableStages: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },

    requestedInfo: {
      type: String,
      default: "",
    },

    lastActionBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    lastActionAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

claimSchema.index({
  organizationId: 1,
  status: 1,
  createdAt: -1,
});

claimSchema.index({
  customerId: 1,
  createdAt: -1,
});
claimSchema.index({
  organizationId: 1,
  createdAt: -1,
});

claimSchema.index({
  organizationId: 1,
  status: 1,
  createdAt: -1,
});

claimSchema.index({
  organizationId: 1,
  assignedTo: 1,
  status: 1,
});

claimSchema.index({
  organizationId: 1,
  dueAt: 1,
  status: 1,
});

module.exports = mongoose.model("Claim", claimSchema);
