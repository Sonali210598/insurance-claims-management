
const mongoose = require("mongoose");

const insuranceProductSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    type: {
      type: String,
      enum: ["VEHICLE", "PROPERTY", "TRAVEL"],
      required: true
    },

    description: {
      type: String,
      default: ""
    },

    coverageLimit: {
      type: Number,
      required: true,
      min: 0
    },

    eligibilityRules: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },

    requiredDocuments: {
      type: [String],
      default: []
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

insuranceProductSchema.index({
  organizationId: 1,
  type: 1
});

module.exports = mongoose.model(
  "InsuranceProduct",
  insuranceProductSchema
);
