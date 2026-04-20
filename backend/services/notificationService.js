const Notification = require("../models/Notification");
const { requireAuth } = require("../utils/auth");

function normalizeNotification(notificationDoc) {
  if (!notificationDoc) {
    return null;
  }

  return {
    ...notificationDoc.toObject(),
    id: notificationDoc._id.toString(),
    userId: notificationDoc.userId?.toString(),
    issueId: notificationDoc.issueId?.toString(),
    createdAt: notificationDoc.createdAt?.toISOString()
  };
}

async function createNotification(input) {
  const notification = await Notification.create({
    title: input.title,
    message: input.message,
    type: input.type || "INFO",
    userId: input.userId || undefined,
    audienceRoles: input.audienceRoles || [],
    issueId: input.issueId || undefined
  });

  return normalizeNotification(notification);
}

async function listNotifications(currentUser, unreadOnly = false) {
  requireAuth(currentUser);

  const query = {
    $or: [{ userId: currentUser.id }, { audienceRoles: currentUser.role }]
  };

  if (unreadOnly) {
    query.isRead = false;
  }

  const notifications = await Notification.find(query).sort({ createdAt: -1 }).limit(20);
  return notifications.map(normalizeNotification);
}

async function markNotificationRead(id, currentUser) {
  requireAuth(currentUser);

  const notification = await Notification.findById(id);
  if (!notification) {
    throw new Error("Notification not found.");
  }

  const isOwner = notification.userId?.toString() === currentUser.id;
  const isRoleTarget = notification.audienceRoles.includes(currentUser.role);

  if (!isOwner && !isRoleTarget) {
    throw new Error("You do not have permission to update this notification.");
  }

  notification.isRead = true;
  await notification.save();

  return normalizeNotification(notification);
}

module.exports = {
  createNotification,
  listNotifications,
  markNotificationRead,
  normalizeNotification
};
