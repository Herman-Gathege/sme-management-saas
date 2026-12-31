// //frontend/src/api/client.js

const API_BASE = import.meta.env.VITE_API_URL;

export async function apiFetch(url, options = {}, _retry = false) {
  let access = localStorage.getItem("token");

  const makeRequest = (token) =>
    fetch(`${API_BASE}${url}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    });

  let res = await makeRequest(access);

  // JSON guard: never try to parse HTML (e.g. SPA fallback) as JSON.
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("application/json")) {
    const text = await res.text();
    throw Object.assign(
      new Error("Non-JSON response: " + text.slice(0, 80)),
      { status: res.status, html: true, body: text }
    );
  }

  if ((res.status === 401 || res.status === 403) && !_retry) {
    const refresh = localStorage.getItem("refresh");

    if (!refresh) {
      localStorage.removeItem("token");
      localStorage.removeItem("refresh");
      localStorage.removeItem("role");
      localStorage.removeItem("org");
      throw Object.assign(new Error("No refresh token"), {
        status: 401,
        auth: true,
      });
    }

    const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${refresh}`,
      },
    });

    if (!refreshRes.ok) {
      localStorage.removeItem("token");
      localStorage.removeItem("refresh");
      localStorage.removeItem("role");
      localStorage.removeItem("org");
      throw Object.assign(new Error("Refresh failed"), {
        status: refreshRes.status || 401,
        auth: true,
      });
    }

    const data = await refreshRes.json();
    localStorage.setItem("token", data.access_token);

    // retry once ONLY with the new access token
    return apiFetch(url, options, true);
  }

  return res;
}
