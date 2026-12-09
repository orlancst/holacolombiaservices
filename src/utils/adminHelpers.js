const SUPPORTED_SUFFIXES = ['es', 'pt'];

/**
 * Returns the localized property from a multilingual database record.
 */
export const getTranslatedValue = (obj, prefix, lang = 'en') => {
    if (!obj) return '-';
    const normalizedLang = (lang || 'en').slice(0, 2).toLowerCase();
    const suffix = SUPPORTED_SUFFIXES.includes(normalizedLang) ? normalizedLang : 'en';
    return obj[`${prefix}_${suffix}`] || obj[`${prefix}_en`] || '-';
};

/**
 * Formats an ISO timestamp for display in the active locale.
 */
export const formatRequestDate = (dateString, lang = 'en', includeWeekday = false) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '-';

    return date.toLocaleDateString(lang, {
        ...(includeWeekday ? { weekday: 'long' } : {}),
        year: 'numeric',
        month: includeWeekday ? 'long' : 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const STATUS_BADGE_CLASSES = {
    1: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    2: 'bg-blue-100 text-blue-800 border-blue-200',
    3: 'bg-purple-100 text-purple-800 border-purple-200',
    4: 'bg-green-100 text-green-800 border-green-200',
    5: 'bg-red-100 text-red-800 border-red-200',
};

/**
 * Returns Tailwind classes for a service request status badge.
 */
export const getStatusBadgeClass = (statusId) =>
    STATUS_BADGE_CLASSES[statusId] || 'bg-gray-100 text-gray-800 border-gray-200';

/**
 * Builds a clean wa.me link from a stored WhatsApp number, or null if empty.
 */
export const getWhatsAppUrl = (phoneNumber) => {
    if (!phoneNumber) return null;
    const digits = String(phoneNumber).replace(/\D/g, '');
    return digits ? `https://wa.me/${digits}` : null;
};
