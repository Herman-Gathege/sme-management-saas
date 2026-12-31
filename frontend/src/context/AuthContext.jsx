//frontend/src/context/AuthContext.jsx

import { createContext, useContext, useEffect, useState } from "react";
import { getMe } from "../api/auth";
import { getTokenMeta, isTokenExpired } from "../utils/jwt";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [branchId, setBranchId] = useState(null);
  const [deviceId, setDeviceId] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("refresh");
    localStorage.removeItem("role");
    localStorage.removeItem("org");
    setUser(null);
    setOrganization(null);
    setBranchId(null);
    setDeviceId(null);
  };

  const logout = () => {
    clearSession();
    window.location.href = "/login";
  };

  useEffect(() => {
    const token = localStorage.getItem("token");

    // Stale-token trap: clear invalid/expired tokens before any /me call
    if (!token || isTokenExpired(token)) {
      clearSession();
      setLoading(false);
      return;
    }

    const init = async () => {
      // 1. Populate user from JWT immediately (no /me wait) → instant routing
      const meta = getTokenMeta(token);
      if (meta) {
        setUser({
          role: meta.role,
          organization_id: meta.organizationId,
          id: meta.userId,
          email: null,
          full_name: null,
        });
      }

      // 2. Enrich from /me (email, full_name, org object)
      try {
        const me = await getMe();
        setUser(me.user);
        setOrganization(me.organization);
        setBranchId(me.user?.branch_id || null);
        setDeviceId(me.device?.id || me.user?.device_id || null);
      } catch (err) {
        const status = err && err.status;
        // Real auth failure → clear and go to login
        if (status === 401 || status === 403) {
          clearSession();
        } else {
          // Network / HTML / 5xx → KEEP the JWT-derived user, do NOT clear storage
          console.warn("getMe failed (non-auth):", err);
        }
      } finally {
        setLoading(false);
      }
    };

    init();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        organization,
        branchId,
        deviceId,
        loading,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
