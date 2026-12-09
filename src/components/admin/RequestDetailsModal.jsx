import { useTranslation } from 'react-i18next';
import {
    getTranslatedValue,
    formatRequestDate,
    getStatusBadgeClass,
    getWhatsAppUrl,
} from '../../utils/adminHelpers';

const RequestDetailsModal = ({
    request,
    isOpen,
    onClose,
    statuses = [],
    onStatusChange,
    updatingStatusId,
}) => {
    const { t, i18n } = useTranslation();
    const currentLang = i18n.language;

    if (!isOpen || !request) return null;

    const whatsappUrl = getWhatsAppUrl(request.whatsapp_number);
    const isUpdating = updatingStatusId === request.id;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            ></div>

            {/* Modal */}
            <div className="flex min-h-full items-center justify-center p-4">
                <div className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                    {/* Header */}
                    <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-2xl flex items-center justify-between">
                        <h2 className="text-xl font-bold text-gray-900">
                            {t('admin.moreInfo')}
                        </h2>
                        <button
                            onClick={onClose}
                            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                            aria-label={t('admin.close')}
                        >
                            <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {/* Content */}
                    <div className="px-6 py-6 space-y-6">
                        {/* Personal Information */}
                        <div>
                            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
                                {t('form.section1')}
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm text-gray-500">{t('form.fullName')}</p>
                                    <p className="font-medium text-gray-900">{request.fullname}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">{t('form.nationality')}</p>
                                    <p className="font-medium text-gray-900">{request.nationality || '-'}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">{t('form.email')}</p>
                                    <p className="font-medium text-gray-900 break-all">{request.email}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">{t('form.whatsapp')}</p>
                                    <p className="font-medium text-gray-900">{request.whatsapp_number}</p>
                                </div>
                            </div>
                        </div>

                        {/* Service Information */}
                        <div className="border-t border-gray-100 pt-6">
                            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
                                {t('form.section2')}
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm text-gray-500">{t('form.serviceType')}</p>
                                    <p className="font-medium text-gray-900">
                                        {getTranslatedValue(request.service_types, 'name', currentLang)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">{t('form.requiredLanguage')}</p>
                                    <p className="font-medium text-gray-900">
                                        {getTranslatedValue(request.service_languages, 'lang', currentLang)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">{t('form.desiredDate')}</p>
                                    <p className="font-medium text-gray-900">
                                        {formatRequestDate(request.service_date, currentLang, true)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">{t('form.estimatedDuration')}</p>
                                    <p className="font-medium text-gray-900">
                                        {getTranslatedValue(request.service_duration_types, 'duration', currentLang)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Accompaniment Types (if interpretation service) */}
                        {request.main_service === 1 && request.request_accompainments && request.request_accompainments.length > 0 && (
                            <div className="border-t border-gray-100 pt-6">
                                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
                                    {t('form.section3')}
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                    {request.request_accompainments.map((acc, index) => (
                                        <span
                                            key={acc.id || index}
                                            className="px-3 py-1 bg-primary/20 text-gray-800 rounded-full text-sm"
                                        >
                                            {getTranslatedValue(acc.accompainment_types, 'name', currentLang)}
                                        </span>
                                    ))}
                                </div>
                                {request.accompaniment_other && (
                                    <p className="mt-3 text-sm text-gray-600">
                                        <span className="font-medium">{t('form.other')}:</span> {request.accompaniment_other}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Spanish Classes (if spanish class service) */}
                        {request.main_service === 2 && (
                            <div className="border-t border-gray-100 pt-6">
                                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
                                    {t('form.section7')}
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                    {request.spanish_survival && (
                                        <span className="inline-flex px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                                            {t('form.survival')}
                                        </span>
                                    )}
                                    {request.spanish_daily && (
                                        <span className="inline-flex px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                                            {t('form.dailyLife')}
                                        </span>
                                    )}
                                    {request.spanish_conversational && (
                                        <span className="inline-flex px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                                            {t('form.conversational')}
                                        </span>
                                    )}
                                </div>
                                <p className="mt-3 text-sm text-gray-600">
                                    <span className="font-medium">{t('form.modality')}:</span>{' '}
                                    {request.spanish_class_modality === 1 ? t('form.inPerson') : request.spanish_class_modality === 2 ? t('form.online') : '-'}
                                </p>
                            </div>
                        )}

                        {/* Additional Message */}
                        {request.additional_message && (
                            <div className="border-t border-gray-100 pt-6">
                                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
                                    {t('form.section8')}
                                </h3>
                                <p className="text-gray-700 bg-gray-50 p-4 rounded-xl whitespace-pre-wrap">
                                    {request.additional_message}
                                </p>
                            </div>
                        )}

                        {/* Request Status */}
                        <div className="border-t border-gray-100 pt-6">
                            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
                                {t('admin.status')}
                            </h3>
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="flex items-center gap-3">
                                    <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusBadgeClass(request.status_id)}`}>
                                        {getTranslatedValue(request.service_req_statuses, 'status', currentLang)}
                                    </span>

                                    {statuses.length > 0 && onStatusChange && (
                                        <select
                                            value={request.status_id || ''}
                                            onChange={(e) => onStatusChange(request.id, Number(e.target.value))}
                                            disabled={isUpdating}
                                            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-700 focus:border-primary-darker focus:ring-2 focus:ring-primary/20 outline-none disabled:opacity-50"
                                            aria-label={t('admin.changeStatus')}
                                        >
                                            {statuses.map((status) => (
                                                <option key={status.id} value={status.id}>
                                                    {getTranslatedValue(status, 'status', currentLang)}
                                                </option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                                <span className="text-sm text-gray-500">
                                    {t('admin.createdAt')}: {formatRequestDate(request.created_at, currentLang, false)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 rounded-b-2xl flex flex-wrap justify-end gap-3">
                        {whatsappUrl && (
                            <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors"
                            >
                                {t('admin.whatsappChat')}
                            </a>
                        )}
                        <a
                            href={`mailto:${request.email}?subject=Hola Colombia Services - Service Request`}
                            className="inline-flex items-center px-4 py-2 bg-primary hover:bg-primary-dark text-gray-900 font-medium rounded-lg transition-colors"
                        >
                            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            {t('admin.sendEmail')}
                        </a>
                        <button
                            onClick={onClose}
                            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition-colors"
                        >
                            {t('admin.close')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RequestDetailsModal;
