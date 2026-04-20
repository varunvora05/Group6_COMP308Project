const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const { sanitizeUser } = require("../utils/auth");

function normalizeRole(role) {
  const normalizedRole = (role || "RESIDENT").toUpperCase();
  const allowedRoles = ["RESIDENT", "STAFF", "ADVOCATE"];

  if (!allowedRoles.includes(normalizedRole)) {
    throw new Error("Invalid role supplied.");
  }

  return normalizedRole;
}

function signToken(user) {
  return jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

async function register(input) {
  const name = input.name?.trim();
  const email = input.email?.trim().toLowerCase();
  const password = input.password;
  const role = normalizeRole(input.role);
  const department = input.department?.trim() || "Community Services";

  if (!name || !email || !password) {
    throw new Error("Name, email, and password are required.");
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new Error("A user with that email already exists.");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role,
    department
  });

  return {
    token: signToken(user),
    user: sanitizeUser(user)
  };
}

async function login(input) {
  const email = input.email?.trim().toLowerCase();
  const password = input.password;

  if (!email || !password) {
    throw new Error("Email and password are required.");
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw new Error("Invalid email or password.");
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new Error("Invalid email or password.");
  }

  return {
    token: signToken(user),
    user: sanitizeUser(user)
  };
}

async function getUserById(id) {
  if (!id) {
    return null;
  }

  return User.findById(id);
}

async function listUsers(role) {
  const query = role ? { role: normalizeRole(role) } : {};
  const users = await User.find(query).sort({ name: 1 });
  return users.map(sanitizeUser);
}

module.exports = {
  getUserById,
  login,
  listUsers,
  register
};
