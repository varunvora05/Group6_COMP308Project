function requireAuth(user) {
  if (!user) {
    throw new Error("Authentication is required.");
  }
}

function requireRole(user, roles) {
  requireAuth(user);
  if (!roles.includes(user.role)) {
    throw new Error("You do not have permission to perform this action.");
  }
}

function sanitizeUser(userDoc) {
  if (!userDoc) {
    return null;
  }

  return {
    id: userDoc._id.toString(),
    name: userDoc.name,
    email: userDoc.email,
    role: userDoc.role,
    department: userDoc.department,
    createdAt: userDoc.createdAt?.toISOString()
  };
}

module.exports = {
  requireAuth,
  requireRole,
  sanitizeUser
};
