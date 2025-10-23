// models/DeletedItem.js
const mongoose = require("mongoose");

const deletedItemSchema = new mongoose.Schema({
  itemType: {
    type: String,
    enum: ["class", "user", "classwork", "quiz", "message"],
    required: true
  },
  itemData: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  deletedAt: {
    type: Date,
    default: Date.now
  },
  originalId: {
    type: String,
    required: true
  },
  canRestore: {
    type: Boolean,
    default: true
  },
  expiresAt: {
    type: Date,
    default: () => new Date(+new Date() + 30*24*60*60*1000) // 30 days
  }
}, { timestamps: true });

// Auto-delete after expiration
deletedItemSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("DeletedItem", deletedItemSchema);