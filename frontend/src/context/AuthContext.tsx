import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';

interface AuthContextType {
    session: Session | null;
    user: User | null;
    isGuest: boolean;
    loading: boolean;
    signInWithGoogle: () => Promise<void>;
    signInAsGuest: () => void;
    signOut: () => Promise<void>;
}

const GUEST_KEY = 'zq_guest_session';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState<Session | null>(null);
    const [isGuest, setIsGuest] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Check for existing guest session
        if (sessionStorage.getItem(GUEST_KEY) === 'true') {
            setIsGuest(true);
            setLoading(false);
            return;
        }

        // Get initial Supabase session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setLoading(false);
        }).catch(() => {
            setLoading(false);
        });

        // Listen for auth changes
        let subscription: { unsubscribe: () => void } | undefined;
        try {
            const result = supabase.auth.onAuthStateChange(
                (_event, session) => {
                    setSession(session);
                    setLoading(false);
                }
            );
            subscription = result.data.subscription;
        } catch {
            setLoading(false);
        }

        return () => subscription?.unsubscribe();
    }, []);

    const signInWithGoogle = async () => {
        await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: `${window.location.origin}/upload`,
            },
        });
    };

    const signInAsGuest = () => {
        sessionStorage.setItem(GUEST_KEY, 'true');
        setIsGuest(true);
    };

    const signOut = async () => {
        if (isGuest) {
            sessionStorage.removeItem(GUEST_KEY);
            setIsGuest(false);
        } else {
            await supabase.auth.signOut();
            setSession(null);
        }
    };

    const value: AuthContextType = {
        session,
        user: session?.user ?? null,
        isGuest,
        loading,
        signInWithGoogle,
        signInAsGuest,
        signOut,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
