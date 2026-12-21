const mongoose = require("mongoose");

const deploymentSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    version: {
      type: String,
      required: [true, "Version is required"],
      match: [/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/, "Version must be stable semver (for example 1.2.0)"],
    },
    environment: {
      type: String,
      required: [true, "Environment is required"],
      enum: ["dev", "staging", "prod"],
    },
    status: {
      type: String,
      required: [true, "Status is required"],
      enum: ["success", "failed", "rolled_back"],
    },
    commitUrl: {
      type: String,
      trim: true,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    deployedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

deploymentSchema.index(
  { service: 1, environment: 1, version: 1 },
  { unique: true },
);

module.exports = mongoose.model("Deployment", deploymentSchema);
