import api from "../api/axios";

let cachedUser = null;
let pendingRequest = null;

export function getCurrentUser() {
  if (cachedUser) return Promise.resolve(cachedUser);
  if (pendingRequest) return pendingRequest;

  pendingRequest = api.get("/auth/me/")
    .then((response) => {
      cachedUser = response.data;
      return cachedUser;
    })
    .finally(() => {
      pendingRequest = null;
    });

  return pendingRequest;
}

export function getCachedCurrentUser() {
  return cachedUser;
}

export function cacheCurrentUser(user) {
  cachedUser = user;
}

export function clearAuth() {
  localStorage.removeItem("access");
  localStorage.removeItem("refresh");
  cachedUser = null;
  pendingRequest = null;
}
