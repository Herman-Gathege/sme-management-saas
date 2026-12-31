export function clearAuthStorage() {
  const keys = ["token", "refresh", "role", "org", "user", "user_id", "email", "remembered_user", "remember_me", "last_user"];
  keys.forEach((k) => localStorage.removeItem(k));
  Object.keys(sessionStorage).forEach((k) => {
    if (/token|refresh|role|org|user|auth/i.test(k)) sessionStorage.removeItem(k);
  });
}
