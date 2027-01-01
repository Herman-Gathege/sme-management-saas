// //frontend/src/api/client.js

import { clearAuthStorage } from "../utils/auth";

const API_BASE = import.meta.env.VITE_API_URL;

let refreshInFlight = null;

const doRefresh = () => {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const rt = localStorage.getItem("refresh");
      if (!rt) throw Object.assign(new Error("No refresh token"), { status: 401, auth: true });
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${rt}`,
          "Content-Type": "application/json"
        },
        body: "{}"
      });
      if (!res.ok) throw Object.assign(new Error(`refresh ${res.status}`),
        { status: res.status, auth: true });
      const data = await res.json();
      localStorage.setItem("token", data.access_token);
      if (data.refresh_token) localStorage.setItem("refresh", data.refresh_token);
      return data.access_token;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
};

export async function apiFetch(input, options = {}, _retry = false) {
  const url = typeof input === "string" ? input : (input?.url || "");
  const isAuthUrl = /\/auth\/(login|refresh|forgot-password|reset-password)/.test(url);

  const makeRequest = (token) =>
    fetch(`${API_BASE}${url}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
        ...(token && !options.headers?.Authorization && {
          Authorization: `Bearer ${token}`,
        }),
      },
    });

  let res = await makeRequest(localStorage.getItem("token"));

  // JSON guard: never try to parse HTML (e.g. SPA fallback) as JSON.
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("application/json")) {
    const text = await res.text();
    throw Object.assign(
      new Error("Non-JSON response: " + text.slice(0, 80)),
      { status: res.status, html: true, body: text }
    );
  }

  if (res.status === 401 && !_retry) {
    if (isAuthUrl) {
      throw Object.assign(new Error(`auth endpoint, no refresh: ${url}`),
        { status: res.status });
    }

    if (!localStorage.getItem("refresh")) {
      clearAuthStorage();
      throw Object.assign(new Error("No refresh token"), {
        status: 401,
        auth: true,
      });
    }

    try {
      await doRefresh();
    } catch (err) {
      clearAuthStorage();
      throw err;
    }

    // retry once ONLY with the new access token
    return apiFetch(url, options, true);
  }

  return res;
}
