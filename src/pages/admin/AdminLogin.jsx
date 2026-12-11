import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Turnstile } from '@marsidev/react-turnstile';
import { useAuth } from '../../context/useAuth';
import AdminErrorScreen from '../../components/admin/AdminErrorScreen';

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

const ERROR_MESSAGE_KEYS = {
    invalid_credentials: 'admin.invalidCredentials',
    captcha_failed: 'admin.captchaFailed',
    too_many_attempts: 'admin.tooManyAttempts',
    connection_error: 'admin.connectionError',
    access_denied: 'admin.accessDenied',
    profile_not_found: 'admin.profileNotFound',
    session_expired: 'admin.sessionExpired',
};

const AdminLogin = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const { signIn, signOut, retry, hasAdminAccess, loading, connectionError, authError } = useAuth();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [submitError, setSubmitError] = useState(null);
    const [captchaToken, setCaptchaToken] = useState('');
    const turnstileRef = useRef(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (hasAdminAccess && !loading) {
            const from = location.state?.from?.pathname || '/admin/dashboard';
            navigate(from, { replace: true });
        }
    }, [hasAdminAccess, loading, navigate, location.state]);

    const errorCode = submitError || authError;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitError(null);
        setIsSubmitting(true);

        const { errorCode: signInError } = await signIn(email, password, captchaToken || undefined);

        // Turnstile tokens work once, so every attempt needs a new one
        setCaptchaToken('');
        turnstileRef.current?.reset();
        setIsSubmitting(false);
        if (signInError) setSubmitError(signInError);
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <svg className="animate-spin h-12 w-12 text-primary-darker" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            </div>
        );
    }

    if (connectionError) {
        return (
            <AdminErrorScreen
                message={t('admin.connectionError')}
                onRetry={retry}
                onSignOut={signOut}
            />
        );
    }

    const canSubmit = !isSubmitting && (!TURNSTILE_SITE_KEY || !!captchaToken);

    return (
        <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-gray-900 to-gray-800 px-4">
            <div className="max-w-md w-full">
                {/* Logo and Title */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-full mb-4">
                        <svg className="w-8 h-8 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-2">
                        {t('admin.login')}
                    </h1>
                    <p className="text-gray-400">Hola Colombia Services</p>
                </div>

                {/* Login Form */}
                <div className="bg-white rounded-2xl shadow-2xl p-8">
                    {errorCode && (
                        <div role="alert" className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
                            <p className="text-red-700 text-sm">{t(ERROR_MESSAGE_KEYS[errorCode])}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label htmlFor="admin-email" className="block text-sm font-medium text-gray-700 mb-2">
                                {t('admin.email')}
                            </label>
                            <input
                                id="admin-email"
                                type="email"
                                autoComplete="username"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary-darker focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                placeholder="admin@example.com"
                            />
                        </div>

                        <div>
                            <label htmlFor="admin-password" className="block text-sm font-medium text-gray-700 mb-2">
                                {t('admin.password')}
                            </label>
                            <input
                                id="admin-password"
                                type="password"
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary-darker focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                placeholder="••••••••"
                            />
                        </div>

                        {TURNSTILE_SITE_KEY && (
                            <Turnstile
                                ref={turnstileRef}
                                siteKey={TURNSTILE_SITE_KEY}
                                options={{ size: 'flexible', language: i18n.language.slice(0, 2) }}
                                onSuccess={setCaptchaToken}
                                onExpire={() => setCaptchaToken('')}
                                onError={() => {
                                    setCaptchaToken('');
                                    setSubmitError('captcha_failed');
                                }}
                            />
                        )}

                        <button
                            type="submit"
                            disabled={!canSubmit}
                            className={`w-full py-4 rounded-xl font-semibold text-lg transition-all duration-300 flex items-center justify-center ${!canSubmit
                                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                : 'bg-gray-800 text-white hover:bg-gray-900 shadow-lg hover:shadow-xl'
                                }`}
                        >
                            {isSubmitting ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    {t('admin.loading')}
                                </>
                            ) : (
                                t('admin.signIn')
                            )}
                        </button>
                    </form>
                </div>

                {/* Back to home link */}
                <div className="text-center mt-6">
                    <Link to="/" className="text-gray-400 hover:text-white text-sm transition-colors">
                        ← {t('admin.backToWebsite')}
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default AdminLogin;
