const { serviceRequest } = require("./serviceClient");

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || "http://127.0.0.1:4002";

function register(input) {
  return serviceRequest(AUTH_SERVICE_URL, "/register", {
    method: "POST",
    body: input
  });
}

function login(input) {
  return serviceRequest(AUTH_SERVICE_URL, "/login", {
    method: "POST",
    body: input
  });
}

function getUserById(id) {
  return serviceRequest(AUTH_SERVICE_URL, `/users/${id}`);
}

function listUsers(role) {
  const query = role ? `?role=${encodeURIComponent(role)}` : "";
  return serviceRequest(AUTH_SERVICE_URL, `/users${query}`);
}

module.exports = {
  getUserById,
  listUsers,
  login,
  register
};
