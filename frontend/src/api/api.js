// Small wrapper around fetch, so every page talks to the API the same way.

export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

const TOKEN_KEY = "token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// The token is a JWT, and its payload holds the user id in "sub".
// This is only used to decide what to show (for example the Edit button).
// The server checks the real permissions on every request.
export function getCurrentUserId() {
  const token = getToken();
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return Number(payload.sub);
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// FastAPI sends "detail" as text for our own errors and as a list for
// validation errors. Both are turned into one readable message.
function errorMessage(data, fallback) {
  const detail = data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    const field = first.loc?.slice(1).join(".");
    return field ? `${field}: ${first.msg}` : first.msg;
  }
  return fallback;
}

/**
 * api("/recipes/")                              -> GET
 * api("/recipes/", { method: "POST", body: {} }) -> JSON body
 * api("/recipes/1/images", { method: "POST", formData }) -> file upload
 *
 * Returns the parsed JSON (or null for 204). Throws ApiError otherwise.
 */
export async function api(path, { method = "GET", body, formData } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: payload,
    });
  } catch {
    throw new ApiError("Unable to connect to the server.", 0);
  }

  // An expired or invalid token: log out and go to the login page.
  if (response.status === 401 && token) {
    clearToken();
    sessionStorage.setItem("sessionExpired", "1");
    window.location.assign("/");
    throw new ApiError("Your session has expired.", 401);
  }

  const data =
    response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      errorMessage(data, "Something went wrong."),
      response.status,
    );
  }

  return data;
}
