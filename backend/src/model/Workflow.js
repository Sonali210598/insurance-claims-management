const mongoose = require("mongoose");

const workflowSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },

    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InsuranceProduct",
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
    },

    version: {
      type: Number,
      required: true,
      min: 1,
    },

    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
    },

    stages: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },

    rules: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },

    slaHours: {
      type: Number,
      default: 48,
      min: 1,
    },

    publishedAt: {
      type: Date,
      default: null,
    },

    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

workflowSchema.index(
  { organizationId: 1, productId: 1, version: 1 },
  { unique: true }
);

module.exports = mongoose.model("Workflow", workflowSchema);