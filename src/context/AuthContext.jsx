import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { AuthContext } from './useAuth';

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchUserProfile = useCallback(async (userId) => {
        try {
            const { data, error } = await supabase
                .from('usuarios')
                .select(`
                    *,
                    roles (
                        id,
                        role_name
                    )
                `)
                .eq('id', userId)
                .single();

            if (error) {
                console.error('Error fetching user profile:', error);
                return null;
            }

            return data;
        } catch (error) {
            console.error('Exception fetching user profile:', error);
            return null;
        }
    }, []);

    useEffect(() => {
        let isMounted = true;

        const getSession = async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession();

                if (!isMounted) return;

                if (session?.user) {
                    setUser(session.user);
                    const profile = await fetchUserProfile(session.user.id);
                    if (isMounted) {
                        setUserProfile(profile);
                    }
                }
            } catch (error) {
                console.error('Error restoring auth session:', error);
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        getSession();

        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (_event, session) => {
                if (!isMounted) return;

                if (session?.user) {
                    setUser(session.user);
                    const profile = await fetchUserProfile(session.user.id);
                    if (isMounted) {
                        setUserProfile(profile);
                    }
                } else {
                    setUser(null);
                    setUserProfile(null);
                }
                if (isMounted) {
                    setLoading(false);
                }
            }
        );

        return () => {
            isMounted = false;
            subscription.unsubscribe();
        };
    }, [fetchUserProfile]);

    const signIn = async (email, password) => {
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) {
                return { errorCode: 'invalid_credentials', error: error.message };
            }

            const signedInUser = data?.user;
            if (!signedInUser) {
                return { errorCode: 'invalid_credentials', error: 'Authentication failed' };
            }

            const profile = await fetchUserProfile(signedInUser.id);
            const role = profile?.roles?.role_name?.toLowerCase();

            if (!profile || !profile.roles) {
                await supabase.auth.signOut();
                return { errorCode: 'profile_not_found' };
            }

            if (role !== 'admin' && role !== 'interpreter') {
                await supabase.auth.signOut();
                return { errorCode: 'access_denied' };
            }

            setUser(signedInUser);
            setUserProfile(profile);

            return { data };
        } catch (error) {
            return { errorCode: 'invalid_credentials', error: error.message };
        }
    };

    const signOut = async () => {
        try {
            await supabase.auth.signOut();
            setUser(null);
            setUserProfile(null);
        } catch (error) {
            console.error('Error signing out:', error);
        }
    };

    const roleName = userProfile?.roles?.role_name?.toLowerCase();
    const isAdmin = roleName === 'admin';
    const isInterpreter = roleName === 'interpreter';
    const isAuthenticated = !!user;
    const hasValidProfile = !!userProfile && !!userProfile.roles;
    const hasAdminAccess = isAuthenticated && hasValidProfile && (isAdmin || isInterpreter);

    const value = {
        user,
        userProfile,
        loading,
        isAdmin,
        isInterpreter,
        isAuthenticated,
        hasValidProfile,
        hasAdminAccess,
        signIn,
        signOut,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthProvider;
