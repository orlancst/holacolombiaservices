import { Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/useAuth';
import AdminErrorScreen from './admin/AdminErrorScreen';

const ProtectedRoute = ({ children }) => {
    const { t } = useTranslation();
    const { loading, connectionError, hasAdminAccess, retry, signOut } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="flex flex-col items-center space-y-4">
                    <svg className="animate-spin h-12 w-12 text-primary-darker" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p className="text-gray-600">{t('admin.loading')}</p>
                </div>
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

    if (!hasAdminAccess) {
        return <Navigate to="/admin/login" state={{ from: location }} replace />;
    }

    return children;
};

export default ProtectedRoute;
