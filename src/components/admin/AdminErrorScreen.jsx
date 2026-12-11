import { useTranslation } from 'react-i18next';

const AdminErrorScreen = ({ message, onRetry, onSignOut }) => {
    const { t } = useTranslation();

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
            <div role="alert" className="max-w-md w-full bg-white border border-gray-200 rounded-2xl shadow-lg p-8 text-center">
                <h1 className="text-xl font-bold text-gray-900 mb-2">{t('admin.errorTitle')}</h1>
                <p className="text-gray-600 mb-6">{message}</p>
                <div className="flex flex-col sm:flex-row justify-center gap-3">
                    <button
                        type="button"
                        onClick={onRetry}
                        className="px-5 py-2.5 rounded-lg text-sm font-medium bg-gray-800 text-white hover:bg-gray-900 cursor-pointer transition-colors"
                    >
                        {t('admin.retry')}
                    </button>
                    {onSignOut && (
                        <button
                            type="button"
                            onClick={onSignOut}
                            className="px-5 py-2.5 rounded-lg text-sm font-medium border border-gray-200 text-gray-700 hover:bg-gray-50 cursor-pointer transition-colors"
                        >
                            {t('admin.logout')}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminErrorScreen;
