import mongoose from "mongoose";

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Company name is required"], unique: true, trim: true, maxlength: 120 },
    logo: String,
    industry: { type: String, trim: true, index: true },
    description: { type: String, trim: true, maxlength: 2000 },
    website: { type: String, trim: true },
    location: { type: String, trim: true },
    hrName: { type: String, trim: true },
    hrEmail: { type: String, trim: true, lowercase: true },
    hrPhone: { type: String, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default mongoose.model("Company", companySchema);
