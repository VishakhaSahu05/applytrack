import { useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth.js';
import { onUnauthorized } from '../api/http.js';
import { AuthContext } from '../hooks/useAuth.js';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore an existing session (the httpOnly cookie is sent automatically).
  useEffect(() => {
    const controller = new AbortController();
    authApi
      .me(controller.signal)
      .then(setUser)
      .catch((err) => {
        if (err.name !== 'AbortError') setUser(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, []);

  // If any API call reports an expired session, drop the user; routing then
  // sends them to the login page.
  useEffect(() => onUnauthorized(() => setUser(null)), []);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      async login(credentials) {
        const loggedIn = await authApi.login(credentials);
        setUser(loggedIn);
        return loggedIn;
      },
      async register(details) {
        const created = await authApi.register(details);
        setUser(created);
        return created;
      },
      async logout() {
        try {
          await authApi.logout();
        } finally {
          setUser(null);
        }
      },
    }),
    [user, isLoading],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
