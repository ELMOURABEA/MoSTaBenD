import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser } from '../lib/firebase';
import { isApprovedTeamEmail, isSuperAdminEmail } from '../data/pharmacyData';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isStaff: boolean;
  isSuperAdmin: boolean;
  role: 'super_admin' | 'staff' | 'customer';
  signingIn: boolean;
  authError: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  authReady: false,
  isStaff: false,
  isSuperAdmin: false,
  role: 'customer',
  signingIn: false,
  authError: null,
  signIn: async () => {},
  signOut: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const signIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'تعذر إتمام تسجيل الدخول بحساب Google';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const signOut = async () => {
    await signOutUser();
  };

  const isSuperAdmin = Boolean(
    user?.email && user.emailVerified && isSuperAdminEmail(user.email)
  );

  const isStaff = Boolean(
    isSuperAdmin || (user?.email && user.emailVerified && isApprovedTeamEmail(user.email))
  );

  const role: 'super_admin' | 'staff' | 'customer' = isSuperAdmin
    ? 'super_admin'
    : isStaff
    ? 'staff'
    : 'customer';

  return (
    <AuthContext.Provider
      value={{ user, authReady, isStaff, isSuperAdmin, role, signingIn, authError, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
