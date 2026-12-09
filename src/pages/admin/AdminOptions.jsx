import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/useAuth';
import { getTranslatedValue } from '../../utils/adminHelpers';

const AdminOptions = () => {
    const { t, i18n } = useTranslation();
    const { isAdmin } = useAuth();
    const currentLang = i18n.language;

    const [accompanimentTypes, setAccompanimentTypes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [togglingId, setTogglingId] = useState(null);

    const fetchAccompanimentTypes = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const { data, error: fetchError } = await supabase
                .from('accompainment_types')
                .select('*')
                .order('id');

            if (fetchError) {
                setError(fetchError.message);
            } else {
                setAccompanimentTypes(data || []);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isAdmin) {
            fetchAccompanimentTypes();
        } else {
            setLoading(false);
        }
    }, [isAdmin, fetchAccompanimentTypes]);

    const handleToggleEnabled = async (item) => {
        setError(null);
        setTogglingId(item.id);
        const nextValue = !item.is_enabled;

        try {
            const { error: updateError } = await supabase
                .from('accompainment_types')
                .update({ is_enabled: nextValue })
                .eq('id', item.id);

            if (updateError) {
                setError(updateError.message);
                return;
            }

            setAccompanimentTypes((prev) =>
                prev.map((entry) =>
                    entry.id === item.id ? { ...entry, is_enabled: nextValue } : entry
                )
            );
        } catch (err) {
            setError(err.message);
        } finally {
            setTogglingId(null);
        }
    };

    if (!isAdmin) {
        return (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-8 text-center">
                <h2 className="text-lg font-semibold text-amber-900 mb-2">
                    {t('admin.options')}
                </h2>
                <p className="text-amber-800 text-sm">{t('admin.adminOnly')}</p>
            </div>
        );
    }

    return (
        <div>
            {/* Page Header */}
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900">
                    {t('admin.options')}
                </h1>
                <p className="text-gray-600 mt-1">
                    {t('admin.optionsSubtitle')}
                </p>
            </div>

            {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between">
                    <p className="text-sm text-red-700">{error}</p>
                    <button
                        onClick={fetchAccompanimentTypes}
                        className="text-xs font-medium text-red-700 hover:underline"
                    >
                        {t('admin.retry')}
                    </button>
                </div>
            )}

            {/* Accompaniment Types Toggle Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900">
                            {t('admin.accompanimentOptionsTitle')}
                        </h2>
                        <p className="text-sm text-gray-500">
                            {t('admin.accompanimentOptionsDesc')}
                        </p>
                    </div>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <svg className="animate-spin h-8 w-8 text-primary-darker" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    </div>
                ) : (
                    <ul className="divide-y divide-gray-200">
                        {accompanimentTypes.map((item) => {
                            const isToggling = togglingId === item.id;
                            return (
                                <li key={item.id} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-gray-50">
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">
                                            {getTranslatedValue(item, 'name', currentLang)}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                            EN: {item.name_en} · ES: {item.name_es || '-'} · PT: {item.name_pt || '-'}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={item.is_enabled}
                                        disabled={isToggling}
                                        onClick={() => handleToggleEnabled(item)}
                                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-50 ${item.is_enabled ? 'bg-green-500' : 'bg-gray-300'}`}
                                        title={item.is_enabled ? t('admin.enabled') : t('admin.disabled')}
                                    >
                                        <span
                                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${item.is_enabled ? 'translate-x-5' : 'translate-x-0'}`}
                                        />
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </div>
    );
};

export default AdminOptions;
