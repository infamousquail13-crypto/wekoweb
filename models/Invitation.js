const mongoose = require("mongoose");

const invitationSchema = new mongoose.Schema(
  {
    class: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // teacher who sent invite
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // user invited
    role: { type: String, enum: ["teacher", "student"], required: true },
    status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Invitation", invitationSchema);
