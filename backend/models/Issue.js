const mongoose = require("mongoose");

const issueSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  status: {
    type: String,
    enum: ["OPEN", "IN_PROGRESS", "RESOLVED", "ESCALATED"],
    default: "OPEN"
  },
  location: { type: String, required: true, trim: true },
  latitude: Number,
  longitude: Number,
  neighborhood: String,
  category: { type: String, default: "General" },
  priority: {
    type: String,
    enum: ["LOW", "MEDIUM", "HIGH"],
    default: "MEDIUM"
  },
  alertLevel: {
    type: String,
    enum: ["NORMAL", "WATCH", "URGENT"],
    default: "NORMAL"
  },
  photoUrl: String,
  aiSummary: String,
  aiSuggestedAction: String,
  discussionSummary: String,
  communitySentiment: {
    type: String,
    enum: ["NEGATIVE", "MIXED", "POSITIVE", "NEUTRAL"],
    default: "NEUTRAL"
  },
  communitySentimentScore: {
    type: Number,
    default: 0
  },
  tags: [{ type: String }],
  triageNotes: String,
  resolutionSummary: String,
  assignedTeam: String,
  resolvedAt: Date,
  upvotes: [
    {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      name: String
    }
  ],
  comments: [
    {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      userName: String,
      role: String,
      message: String,
      createdAt: { type: Date, default: Date.now }
    }
  ],
  volunteers: [
    {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      userName: String,
      note: String,
      createdAt: { type: Date, default: Date.now }
    }
  ],
  statusHistory: [
    {
      status: String,
      changedAt: { type: Date, default: Date.now },
      note: String
    }
  ],
  reporterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  assignedToId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

issueSchema.pre("save", function updateTimestamp() {
  this.updatedAt = new Date();
});

module.exports = mongoose.model("Issue", issueSchema);
