const mongoose = require("mongoose");

const formSchema = new mongoose.Schema(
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

    fields: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },

    settings: {
      type: mongoose.Schema.Types.Mixed,
      default: {
        submitButtonText: "Submit Claim",
      },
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

formSchema.index(
  { organizationId: 1, productId: 1, version: 1 },
  { unique: true }
);

module.exports = mongoose.model("Form", formSchema);