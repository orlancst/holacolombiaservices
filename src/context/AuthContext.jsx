import { useState, useEffect, useCallback } from 'react';
import { supabase, AUTH_STORAGE_KEY } from '../lib/supabase';
import { clearActivity, isSessionIdle, recordActivity } from '../utils/sessionActivity';
import { AuthContext } from './useAuth';

const SESSION_TIMEOUT_MS = 15 * 1000;
const PROFILE_TIMEOUT_MS = 10 * 1000;
const STAFF_ROLES = ['admin', 'interpreter'];

const getRoleName = (profile) => profile?.roles?.role_name?.toLowerCase();

const getSignInErrorCode = (error) => {
    if (error.code === 'captcha_failed') return 'captcha_failed';
    if (error.status === 429) return 'too_many_attempts';
    if (error.code === 'invalid_credentials') return 'invalid_credentials';
    // No HTTP status means the request never got an answer
    if (!error.status || error.status >= 500) return 'connection_error';
    return 'invalid_credentials';
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [sessionStatus, setSessionStatus] = useState('loading'); // loading | ready | error
    const [profileResult, setProfileResult] = useState(null); // { userId, profile, failed }
    const [profileAttempt, setProfileAttempt] = useState(0);
    const [authError, setAuthError] = useState(null);

    const userId = user?.id;

    // Always ends the session on this device, even if Supabase cannot be reached
    const endSession = useCallback(async (scope) => {
        setUser(null);
        setProfileResult(null);
        setSessionStatus('ready');
        try {
            const { error } = await supabase.auth.signOut({ scope });
            if (error) throw error;
        } catch (error) {
            console.error('Error signing out:', error);
            localStorage.removeItem(AUTH_STORAGE_KEY);
        }
        clearActivity();
    }, []);

    useEffect(() => {
        const timeout = setTimeout(() => {
            setSessionStatus((current) => (current === 'loading' ? 'error' : current));
        }, SESSION_TIMEOUT_MS);

        // Never await a Supabase call in this callback: supabase-js holds its auth
        // lock until the callback returns, and every query needs that same lock, so
        // the whole client would hang. Only set state here.
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            clearTimeout(timeout);

            if (session?.user) {
                if (isSessionIdle()) {
                    setAuthError('session_expired');
                    setTimeout(() => endSession('local'), 0);
                    return;
                }
                setUser(session.user);
                setSessionStatus('ready');
                return;
            }

            setUser(null);
            setProfileResult(null);
            // A session that is still stored could not be refreshed, usually
            // because the network is down. That is not the same as signed out.
            const refreshFailed =
                event === 'INITIAL_SESSION' && localStorage.getItem(AUTH_STORAGE_KEY) !== null;
            setSessionStatus(refreshFailed ? 'error' : 'ready');
        });

        return () => {
            clearTimeout(timeout);
            subscription.unsubscribe();
        };
    }, [endSession]);

    useEffect(() => {
        if (!userId) return;
        let isCurrent = true;

        const loadProfile = async () => {
            let profile = null;
            let failed = false;
            try {
                const { data, error } = await supabase
                    .from('usuarios')
                    .select('*, roles (id, role_name)')
                    .eq('id', userId)
                    .abortSignal(AbortSignal.timeout(PROFILE_TIMEOUT_MS))
                    .maybeSingle();
                if (error) throw error;
                profile = data;
            } catch (error) {
                console.error('Error fetching user profile:', error);
                failed = true;
            }

            if (!isCurrent) return;

            if (!failed && !STAFF_ROLES.includes(getRoleName(profile))) {
                setAuthError(profile?.roles ? 'access_denied' : 'profile_not_found');
                endSession('local');
                return;
            }
            setProfileResult({ userId, profile, failed });
        };

        loadProfile();

        return () => {
            isCurrent = false;
        };
    }, [userId, profileAttempt, endSession]);

    const signIn = async (email, password, captchaToken) => {
        setAuthError(null);
        recordActivity();
        try {
            const { error } = await supabase.auth.signInWithPassword({
                email,
                password,
                options: { captchaToken },
            });
            return error ? { errorCode: getSignInErrorCode(error) } : {};
        } catch (error) {
            console.error('Error signing in:', error);
            return { errorCode: 'connection_error' };
        }
    };

    const signOut = useCallback(() => {
        setAuthError(null);
        return endSession('global');
    }, [endSession]);

    const expireSession = useCallback(() => {
        setAuthError('session_expired');
        return endSession('local');
    }, [endSession]);

    const retry = () => {
        if (sessionStatus === 'error') {
            window.location.reload();
            return;
        }
        setProfileResult(null);
        setProfileAttempt((attempt) => attempt + 1);
    };

    const currentResult = userId && profileResult?.userId === userId ? profileResult : null;
    const userProfile = currentResult?.profile ?? null;
    const roleName = getRoleName(userProfile);

    const value = {
        user,
        userProfile,
        loading: sessionStatus === 'loading' || (!!userId && !currentResult),
        connectionError: sessionStatus === 'error' || !!currentResult?.failed,
        authError,
        isAdmin: roleName === 'admin',
        isInterpreter: roleName === 'interpreter',
        hasAdminAccess: STAFF_ROLES.includes(roleName),
        signIn,
        signOut,
        expireSession,
        retry,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthProvider;
