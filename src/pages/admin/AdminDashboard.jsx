import { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '../../lib/supabase';
import RequestDetailsModal from '../../components/admin/RequestDetailsModal';
import {
    getTranslatedValue,
    formatRequestDate,
    getStatusBadgeClass,
    getWhatsAppUrl,
} from '../../utils/adminHelpers';

const AdminDashboard = () => {
    const { t, i18n } = useTranslation();
    const currentLang = i18n.language;

    const [requests, setRequests] = useState([]);
    const [statuses, setStatuses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [actionError, setActionError] = useState(null);
    const [updatingStatusId, setUpdatingStatusId] = useState(null);
    const [selectedRequestId, setSelectedRequestId] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [serviceFilter, setServiceFilter] = useState('all');

    const fetchDashboardData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [requestsRes, statusesRes] = await Promise.all([
                supabase
                    .from('service_requests')
                    .select(`
                        *,
                        service_types (id, name_en, name_es, name_pt),
                        service_languages (id, lang_en, lang_es, lang_pt),
                        service_duration_types (id, duration_en, duration_es, duration_pt),
                        service_req_statuses (id, status_en, status_es, status_pt),
                        request_accompainments (
                            id,
                            accompainment_types (id, name_en, name_es, name_pt)
                        )
                    `)
                    .order('created_at', { ascending: false }),
                supabase
                    .from('service_req_statuses')
                    .select('*')
                    .order('id'),
            ]);

            if (requestsRes.error) {
                setError(requestsRes.error.message);
            } else {
                setRequests(requestsRes.data || []);
            }

            if (!statusesRes.error && statusesRes.data) {
                setStatuses(statusesRes.data);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    const handleStatusChange = async (requestId, newStatusId) => {
        setActionError(null);
        setUpdatingStatusId(requestId);
        try {
            const { error: updateError } = await supabase
                .from('service_requests')
                .update({ status_id: newStatusId })
                .eq('id', requestId);

            if (updateError) {
                setActionError(updateError.message);
                return;
            }

            const matchedStatus = statuses.find((s) => s.id === newStatusId) || null;
            setRequests((prev) =>
                prev.map((req) =>
                    req.id === requestId
                        ? {
                            ...req,
                            status_id: newStatusId,
                            service_req_statuses: matchedStatus || req.service_req_statuses,
                        }
                        : req
                )
            );
        } catch (err) {
            setActionError(err.message);
        } finally {
            setUpdatingStatusId(null);
        }
    };

    const selectedRequest = useMemo(
        () => requests.find((req) => req.id === selectedRequestId) || null,
        [requests, selectedRequestId]
    );

    const stats = useMemo(() => {
        return {
            total: requests.length,
            pending: requests.filter((r) => r.status_id === 1).length,
            scheduled: requests.filter((r) => r.status_id === 3).length,
            completed: requests.filter((r) => r.status_id === 4).length,
        };
    }, [requests]);

    const filteredRequests = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return requests.filter((req) => {
            if (statusFilter !== 'all' && String(req.status_id) !== statusFilter) {
                return false;
            }
            if (serviceFilter !== 'all' && String(req.main_service) !== serviceFilter) {
                return false;
            }
            if (query) {
                const matchesName = req.fullname?.toLowerCase().includes(query);
                const matchesEmail = req.email?.toLowerCase().includes(query);
                const matchesPhone = req.whatsapp_number?.toLowerCase().includes(query);
                return matchesName || matchesEmail || matchesPhone;
            }
            return true;
        });
    }, [requests, searchQuery, statusFilter, serviceFilter]);

    const handleViewDetails = (request) => {
        setSelectedRequestId(request.id);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedRequestId(null);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <svg className="animate-spin h-12 w-12 text-primary-darker" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center space-y-4">
                <p className="text-red-700">{t('admin.loadError')}: {error}</p>
                <button
                    onClick={fetchDashboardData}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
                >
                    {t('admin.retry')}
                </button>
            </div>
        );
    }

    return (
        <div>
            {/* Page Header */}
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        {t('admin.serviceRequests')}
                    </h1>
                    <p className="text-gray-600 mt-1">
                        {t('admin.requestsCount', { count: filteredRequests.length })}
                    </p>
                </div>
                <button
                    onClick={fetchDashboardData}
                    className="inline-flex items-center px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors self-start"
                >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    {t('admin.refresh')}
                </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                    <p className="text-xs font-medium text-gray-500 uppercase">{t('admin.stats.total')}</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</p>
                </div>
                <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                    <p className="text-xs font-medium text-yellow-700 uppercase">{t('admin.stats.pending')}</p>
                    <p className="text-2xl font-bold text-yellow-700 mt-1">{stats.pending}</p>
                </div>
                <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                    <p className="text-xs font-medium text-purple-700 uppercase">{t('admin.stats.scheduled')}</p>
                    <p className="text-2xl font-bold text-purple-700 mt-1">{stats.scheduled}</p>
                </div>
                <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                    <p className="text-xs font-medium text-green-700 uppercase">{t('admin.stats.completed')}</p>
                    <p className="text-2xl font-bold text-green-700 mt-1">{stats.completed}</p>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 shadow-sm flex flex-col md:flex-row gap-3">
                <div className="flex-1">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t('admin.searchPlaceholder')}
                        className="w-full px-4 py-2 text-sm border border-gray-200 rounded-lg focus:border-primary-darker focus:ring-2 focus:ring-primary/20 outline-none"
                    />
                </div>
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white text-gray-700 focus:border-primary-darker outline-none"
                    aria-label={t('admin.filterStatus')}
                >
                    <option value="all">{t('admin.allStatuses')}</option>
                    {statuses.map((status) => (
                        <option key={status.id} value={String(status.id)}>
                            {getTranslatedValue(status, 'status', currentLang)}
                        </option>
                    ))}
                </select>
                <select
                    value={serviceFilter}
                    onChange={(e) => setServiceFilter(e.target.value)}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white text-gray-700 focus:border-primary-darker outline-none"
                    aria-label={t('admin.filterService')}
                >
                    <option value="all">{t('admin.allServices')}</option>
                    <option value="1">{t('form.interpretation')}</option>
                    <option value="2">{t('form.spanishClasses')}</option>
                </select>
            </div>

            {actionError && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between">
                    <p className="text-sm text-red-700">{actionError}</p>
                    <button
                        onClick={() => setActionError(null)}
                        className="text-xs font-medium text-red-700 hover:underline"
                    >
                        {t('admin.close')}
                    </button>
                </div>
            )}

            {/* Requests Table */}
            {filteredRequests.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
                    <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <p className="text-gray-500">{t('admin.noRequests')}</p>
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        {t('admin.columns.name')}
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        {t('admin.columns.email')}
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        {t('admin.columns.whatsapp')}
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        {t('admin.columns.serviceDate')}
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        {t('admin.columns.language')}
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        {t('admin.columns.serviceType')}
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        {t('admin.columns.status')}
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        {t('admin.columns.actions')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filteredRequests.map((request) => {
                                    const whatsappUrl = getWhatsAppUrl(request.whatsapp_number);
                                    const isUpdating = updatingStatusId === request.id;

                                    return (
                                        <tr key={request.id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-medium text-gray-900">
                                                    {request.fullname}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm text-gray-600">
                                                    {request.email}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm text-gray-600">
                                                    {request.whatsapp_number}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm text-gray-600">
                                                    {formatRequestDate(request.service_date, currentLang, false)}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                                                    {getTranslatedValue(request.service_languages, 'lang', currentLang)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${request.main_service === 1
                                                    ? 'bg-purple-100 text-purple-800'
                                                    : 'bg-green-100 text-green-800'
                                                    }`}>
                                                    {getTranslatedValue(request.service_types, 'name', currentLang)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {statuses.length > 0 ? (
                                                    <select
                                                        value={request.status_id || ''}
                                                        onChange={(e) => handleStatusChange(request.id, Number(e.target.value))}
                                                        disabled={isUpdating}
                                                        className={`px-2.5 py-1 text-xs font-medium rounded-full border outline-none cursor-pointer disabled:opacity-50 ${getStatusBadgeClass(request.status_id)}`}
                                                        aria-label={t('admin.changeStatus')}
                                                    >
                                                        {statuses.map((status) => (
                                                            <option key={status.id} value={status.id} className="bg-white text-gray-900">
                                                                {getTranslatedValue(status, 'status', currentLang)}
                                                            </option>
                                                        ))}
                                                    </select>
                                                ) : (
                                                    <span className={`px-2.5 py-1 text-xs font-medium rounded-full border ${getStatusBadgeClass(request.status_id)}`}>
                                                        {getTranslatedValue(request.service_req_statuses, 'status', currentLang)}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                                <div className="flex items-center justify-center space-x-1">
                                                    {/* More Info Button */}
                                                    <button
                                                        onClick={() => handleViewDetails(request)}
                                                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title={t('admin.moreInfo')}
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                        </svg>
                                                    </button>

                                                    {/* WhatsApp Button */}
                                                    {whatsappUrl && (
                                                        <a
                                                            href={whatsappUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="p-2 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                                            title={t('admin.whatsappChat')}
                                                        >
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                                            </svg>
                                                        </a>
                                                    )}

                                                    {/* Send Email Button */}
                                                    <a
                                                        href={`mailto:${request.email}?subject=Hola Colombia Services - Service Request`}
                                                        className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                                        title={t('admin.sendEmail')}
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                        </svg>
                                                    </a>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Request Details Modal */}
            <RequestDetailsModal
                request={selectedRequest}
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                statuses={statuses}
                onStatusChange={handleStatusChange}
                updatingStatusId={updatingStatusId}
            />
        </div>
    );
};

export default AdminDashboard;
