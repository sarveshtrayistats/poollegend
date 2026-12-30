import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { storage } from '../services/storage';
// import { setAnalyticsUser } from '@/services/analytics';

type Status = 'loading' | 'signedIn' | 'signedOut';

type SessionState = {
  status: Status;
  userId: string | null;
  name: string | null;
};

type SessionValue = SessionState & {
  signIn: (s: { token: string; userId: string; name: string; email: string }) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

// Called when the server rejects the token (401). Set by SessionProvider.
let unauthorizedHandler: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  unauthorizedHandler = fn;
}
export function notifyUnauthorized() {
  unauthorizedHandler?.();
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ status: 'loading', userId: null, name: null });

  // On startup, read the saved session once.
  useEffect(() => {
    (async () => {
      const token = await storage.getToken();
      const userId = await storage.getUserId();
      const name = await storage.getUserName();
      setState(
        token
          ? { status: 'signedIn', userId, name }
          : { status: 'signedOut', userId: null, name: null }
      );
    })().catch(() => setState({ status: 'signedOut', userId: null, name: null }));
  }, []);

  const signOut = useCallback(async () => {
    await storage.clearSession();
    // setAnalyticsUser(null);
    setState({ status: 'signedOut', userId: null, name: null });
  }, []);

  const signIn = useCallback(
    async (s: { token: string; userId: string; name: string; email: string }) => {
      await storage.saveSession({ token: s.token, userId: s.userId, name: s.name, email: s.email });
    //   setAnalyticsUser(s.userId);
      setState({ status: 'signedIn', userId: s.userId, name: s.name });
    },
    []
  );

  // An expired token anywhere in the app sends the player back to login.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      storage.clearSession().catch(() => {});
    //   setAnalyticsUser(null);
      setState({ status: 'signedOut', userId: null, name: null });
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const value = useMemo(() => ({ ...state, signIn, signOut }), [state, signIn, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}