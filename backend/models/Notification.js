const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  message: { type: String, required: true, trim: true },
  type: { type: String, default: "INFO" },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  audienceRoles: [{ type: String }],
  issueId: { type: mongoose.Schema.Types.ObjectId, ref: "Issue" },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Notification", notificationSchema);
