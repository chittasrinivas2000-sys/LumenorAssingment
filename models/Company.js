const mongoose = require("mongoose");

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    adminEmail: { type: String, required: true, lowercase: true },
    plan: {
      type: String,
      enum: ["Basic", "Pro", "Enterprise"],
      default: "Basic",
    },
    isActive: { type: Boolean, default: true },
    userCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Company", companySchema);
