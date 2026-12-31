export function decodeJwt(token) {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = parts[1];
    const b64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const json = atob(padded);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function getTokenMeta(token) {
  const claims = decodeJwt(token);
  if (!claims) return null;
  return {
    role: claims.role || null,
    organizationId: claims.organization_id ?? null,
    userId: claims.sub ? Number(claims.sub) : null,
    exp: claims.exp ? claims.exp * 1000 : null,
  };
}

export function isTokenExpired(token) {
  const meta = getTokenMeta(token);
  if (!meta || !meta.exp) return true;
  return Date.now() >= meta.exp - 5000;
}
