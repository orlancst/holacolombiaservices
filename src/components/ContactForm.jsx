import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';

const ContactForm = () => {
    const { t, i18n } = useTranslation();
    const [formData, setFormData] = useState({
        // Personal Information
        fullname: '',
        nationality: '',
        countryCode: '',
        email: '',
        whatsapp_number: '',

        // Service Information
        main_service: '', // Will be ID from service_types

        // Accompaniment - array of selected IDs
        accompaniment_types: [], // Array of accompaniment type IDs
        accompaniment_other: '',

        // Language & Date
        service_language_id: '', // Will be ID from service_languages
        service_date: '',
        service_time: '', // Temporary for form, will combine with date
        service_duration_id: '', // Will be ID from service_duration_types

        // Spanish Classes (all booleans)
        spanish_survival: false,
        spanish_daily: false,
        spanish_conversational: false,
        spanish_class_modality: '', // 1 for in-person, 2 for online

        // Additional & Consent
        additional_message: '',
        accept_data_policy: false,
        accept_contact: false,
    });
    const [submitted, setSubmitted] = useState(false);
    const [errors, setErrors] = useState({});
    const [countries, setCountries] = useState([]);
    const [accompanimentTypes, setAccompanimentTypes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch countries from API
    useEffect(() => {
        const fetchCountries = async () => {
            try {
                const response = await fetch('https://countriesnow.space/api/v0.1/countries/codes');
                const result = await response.json();
                if (result.error === false && result.data) {
                    // Sort countries alphabetically by name
                    const sortedCountries = result.data.sort((a, b) =>
                        a.name.localeCompare(b.name)
                    );
                    setCountries(sortedCountries);
                }
            } catch (error) {
                console.error('Error fetching countries:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchCountries();
    }, []);

    // Fetch accompaniment types from Supabase
    useEffect(() => {
        const fetchAccompanimentTypes = async () => {
            try {
                const { data, error } = await supabase
                    .from('accompainment_types')
                    .select('*')
                    .eq('is_enabled', true)
                    .order('id');

                if (error) {
                    console.error('Error fetching accompaniment types:', error);
                } else {
                    setAccompanimentTypes(data || []);
                }
            } catch (error) {
                console.error('Error fetching accompaniment types:', error);
            }
        };
        fetchAccompanimentTypes();
    }, []);

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;

        if (type === 'checkbox') {
            // Handle accompaniment_types array
            if (name === 'accompaniment_types') {
                const typeId = parseInt(value);
                const currentTypes = formData.accompaniment_types || [];
                if (checked) {
                    setFormData({ ...formData, accompaniment_types: [...currentTypes, typeId] });
                } else {
                    setFormData({ ...formData, accompaniment_types: currentTypes.filter(id => id !== typeId) });
                }
            } else {
                setFormData({ ...formData, [name]: checked });
            }
        } else {
            // Only allow numeric characters for WhatsApp number
            if (name === 'whatsapp_number') {
                const numericValue = value.replace(/\D/g, '');
                setFormData({ ...formData, [name]: numericValue });
            } else {
                setFormData({ ...formData, [name]: value });
            }
        }

        // Clear error when field is updated
        if (errors[name]) {
            setErrors({ ...errors, [name]: null });
        }
    };

    const handleNationalityChange = (e) => {
        const selectedCountry = e.target.value;
        const country = countries.find(c => c.name === selectedCountry);

        setFormData({
            ...formData,
            nationality: selectedCountry,
            countryCode: country ? country.dial_code : formData.countryCode
        });

        if (errors.nationality) {
            setErrors({ ...errors, nationality: null });
        }
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.fullname) newErrors.fullname = true;
        if (!formData.email) newErrors.email = true;
        if (!formData.whatsapp_number) newErrors.whatsapp_number = true;
        if (!formData.main_service) newErrors.main_service = true;
        if (!formData.service_language_id) newErrors.service_language_id = true;
        if (!formData.service_date) newErrors.service_date = true;
        if (!formData.accept_data_policy) newErrors.accept_data_policy = true;
        if (!formData.accept_contact) newErrors.accept_contact = true;
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Prevent double submission
        if (isSubmitting) return;
        if (!validateForm()) return;

        setIsSubmitting(true);

        try {
            // 1. Prepare service_date (combine date + time)
            const serviceDatetime = formData.service_time
                ? `${formData.service_date}T${formData.service_time}:00`
                : `${formData.service_date}T12:00:00`;

            // 2. Prepare service request data (generate UUID client-side so INSERT does not require anon SELECT)
            const requestId = crypto.randomUUID();
            const serviceRequestData = {
                id: requestId,
                fullname: formData.fullname,
                nationality: formData.nationality,
                email: formData.email,
                whatsapp_number: `${formData.countryCode}${formData.whatsapp_number}`.replace(/\s+/g, ''),
                main_service: parseInt(formData.main_service),
                accompaniment_other: formData.accompaniment_other || null,
                service_language_id: parseInt(formData.service_language_id),
                service_date: serviceDatetime,
                service_duration_id: formData.service_duration_id ? parseInt(formData.service_duration_id) : null,
                spanish_survival: formData.spanish_survival,
                spanish_daily: formData.spanish_daily,
                spanish_conversational: formData.spanish_conversational,
                spanish_class_modality: formData.spanish_class_modality ? parseInt(formData.spanish_class_modality) : null,
                additional_message: formData.additional_message || null,
                accept_data_policy: formData.accept_data_policy,
                accept_contact: formData.accept_contact,
                status_id: 1 // Pending
            };

            // 3. Insert service_request
            const { error: serviceError } = await supabase
                .from('service_requests')
                .insert([serviceRequestData]);

            if (serviceError) {
                console.error('Error inserting service request:', serviceError);
                alert('Error al enviar el formulario. Por favor, intenta nuevamente.');
                setIsSubmitting(false);
                return;
            }

            // 4. If Interpretation Accompaniment (ID 1), insert accompaniments
            if (formData.main_service === '1' && formData.accompaniment_types.length > 0) {
                const accompanimentRecords = formData.accompaniment_types.map(typeId => ({
                    service_req_id: requestId,
                    accompainment_id: typeId
                }));

                const { error: accompError } = await supabase
                    .from('request_accompainments')
                    .insert(accompanimentRecords);

                if (accompError) {
                    console.error('Error inserting accompaniments:', accompError);
                    // Don't fail the whole request, just log the error
                }
            }

            // 5. Show success
            setSubmitted(true);

        } catch (error) {
            console.error('Unexpected error:', error);
            alert('Error inesperado. Por favor, intenta nuevamente.');
            setIsSubmitting(false);
        }
    };


    if (submitted) {
        return (
            <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-br from-green-50 to-emerald-50">
                <div className="max-w-2xl w-full bg-white rounded-3xl shadow-2xl p-12 text-center border border-green-100">
                    {/* Success Icon */}
                    <div className="mb-8">
                        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                            <svg className="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                            </svg>
                        </div>
                    </div>

                    {/* Title */}
                    <h2 className="text-4xl font-bold text-gray-900 mb-4">
                        {t('contact.successTitle')}
                    </h2>

                    {/* Message */}
                    <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                        {t('contact.successMessage')}
                    </p>

                    {/* Additional Info */}
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-8">
                        <div className="flex items-start space-x-3">
                            <svg className="w-6 h-6 text-blue-600 mt-1 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"></path>
                            </svg>
                            <div className="text-left">
                                <h3 className="font-semibold text-blue-900 mb-2">{t('contact.nextSteps')}</h3>
                                <p className="text-blue-800 text-sm leading-relaxed">
                                    {t('contact.nextStepsMessage')}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Home Button */}
                    <button
                        onClick={() => window.location.href = '/'}
                        className="bg-gray-800 hover:bg-gray-900 text-white font-semibold px-8 py-4 rounded-xl cursor-pointer transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                    >
                        {t('contact.returnHome')}
                    </button>
                </div>
            </div>
        );
    }

    const inputClasses = (fieldName) =>
        `w-full px-4 py-3 rounded-xl border ${errors[fieldName] ? 'border-red-400 bg-red-50' : 'border-gray-200'
        } focus:border-primary-darker focus:ring-2 focus:ring-primary/20 outline-none transition-all`;

    const labelClasses = 'block text-sm font-medium text-gray-700 mb-2';

    return (
        <form onSubmit={handleSubmit} className="space-y-8">
            {/* Section 1: Personal Information */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center">
                    <span className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-sm font-bold mr-3">1</span>
                    {t('form.section1')}
                </h3>
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <label className={labelClasses}>
                            {t('form.fullName')} <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            name="fullname"
                            value={formData.fullname}
                            onChange={handleInputChange}
                            className={inputClasses('fullname')}
                        />
                    </div>
                    <div>
                        <label className={labelClasses}>{t('form.nationality')}</label>
                        <select
                            name="nationality"
                            value={formData.nationality}
                            onChange={handleNationalityChange}
                            className={inputClasses('nationality')}
                            disabled={loading}
                        >
                            <option value="">{loading ? 'Loading countries...' : 'Select your country'}</option>
                            {countries.map((country) => (
                                <option key={country.code} value={country.name}>
                                    {country.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className={labelClasses}>
                            {t('form.email')} <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            className={inputClasses('email')}
                        />
                    </div>
                    <div>
                        <label className={labelClasses}>
                            {t('form.whatsapp')} <span className="text-red-500">*</span>
                        </label>
                        <div className="flex gap-2">
                            <select
                                name="countryCode"
                                value={formData.countryCode}
                                onChange={handleInputChange}
                                className={`px-4 py-3 rounded-xl border ${errors.whatsapp_number ? 'border-red-400 bg-red-50' : 'border-gray-200'
                                    } focus:border-primary-darker focus:ring-2 focus:ring-primary/20 outline-none transition-all w-32`}
                                disabled={loading}
                            >
                                <option value="">Code</option>
                                {countries.map((country) => (
                                    <option key={country.code} value={country.dial_code}>
                                        {country.dial_code} ({country.code})
                                    </option>
                                ))}
                            </select>
                            <input
                                type="tel"
                                name="whatsapp_number"
                                maxLength={10}
                                value={formData.whatsapp_number}
                                onChange={handleInputChange}
                                placeholder="3001234567"
                                className={`flex-1 px-4 py-3 rounded-xl border ${errors.whatsapp_number ? 'border-red-400 bg-red-50' : 'border-gray-200'
                                    } focus:border-primary-darker focus:ring-2 focus:ring-primary/20 outline-none transition-all`}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Section 2: Service Type */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center">
                    <span className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-sm font-bold mr-3">2</span>
                    {t('form.section2')}
                </h3>
                <div>
                    <label className={labelClasses}>
                        {t('form.serviceType')} <span className="text-red-500">*</span>
                    </label>
                    <select
                        name="main_service"
                        value={formData.main_service}
                        onChange={handleInputChange}
                        className={inputClasses('main_service')}
                    >
                        <option value="">{t('form.selectService')}</option>
                        <option value="1">{t('form.interpretation')}</option>
                        <option value="2">{t('form.spanishClasses')}</option>
                    </select>
                </div>
            </div>

            {/* Section 3: Service Details (conditional) */}
            {formData.main_service === '1' && (
                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                    <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center">
                        <span className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-sm font-bold mr-3">3</span>
                        {t('form.section3')}
                    </h3>
                    <p className="text-sm text-gray-600 mb-4">{t('form.selectAccompaniment')}</p>
                    <div className="grid md:grid-cols-2 gap-4">
                        {accompanimentTypes.map((type) => {
                            const currentLang = i18n.language;
                            const labelKey = currentLang === 'es' ? 'name_es' : currentLang === 'pt' ? 'name_pt' : 'name_en';
                            const label = type[labelKey] || type.name_en;

                            return (
                                <label key={type.id} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors">
                                    <input
                                        type="checkbox"
                                        name="accompaniment_types"
                                        value={type.id}
                                        checked={formData.accompaniment_types.includes(type.id)}
                                        onChange={handleInputChange}
                                        className="w-5 h-5 text-primary-darker rounded border-gray-300 focus:ring-primary"
                                    />
                                    <span className="text-gray-700">{label}</span>
                                </label>
                            );
                        })}
                    </div>
                    <div className="mt-4">
                        <label className={labelClasses}>{t('form.other')}</label>
                        <input
                            type="text"
                            name="accompaniment_other"
                            value={formData.accompaniment_other}
                            onChange={handleInputChange}
                            placeholder={t('form.otherSpecify')}
                            className={inputClasses('accompaniment_other')}
                        />
                    </div>
                </div>
            )}

            {/* Section 4: Language */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center">
                    <span className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-sm font-bold mr-3">4</span>
                    {t('form.section4')}
                </h3>
                <div>
                    <label className={labelClasses}>
                        {t('form.requiredLanguage')} <span className="text-red-500">*</span>
                    </label>
                    <select
                        name="service_language_id"
                        value={formData.service_language_id}
                        onChange={handleInputChange}
                        className={inputClasses('service_language_id')}
                    >
                        <option value="">{t('form.selectLanguage')}</option>
                        <option value="1">{t('form.english')}</option>
                        <option value="2">{t('form.portuguese')}</option>
                        <option value="3">{t('form.french')}</option>
                        <option value="4">{t('form.german')}</option>
                        <option value="5">{t('form.chinese')}</option>
                        <option value="6">{t('form.signLanguage')}</option>
                    </select>
                    <p className="mt-3 text-sm text-yellow-700 bg-yellow-50 p-3 rounded-lg">
                        ⚠️ {t('form.languageNote')}
                    </p>
                </div>
            </div>

            {/* Section 5: Date & Duration */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center">
                    <span className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-sm font-bold mr-3">5</span>
                    {t('form.section5')}
                </h3>
                <div className="grid md:grid-cols-3 gap-6">
                    <div>
                        <label className={labelClasses}>
                            {t('form.desiredDate')} <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="date"
                            name="service_date"
                            value={formData.service_date}
                            onChange={handleInputChange}
                            className={inputClasses('service_date')}
                        />
                    </div>
                    <div>
                        <label className={labelClasses}>{t('form.approximateTime')}</label>
                        <input
                            type="time"
                            name="service_time"
                            value={formData.service_time}
                            onChange={handleInputChange}
                            className={inputClasses('service_time')}
                        />
                    </div>
                    <div>
                        <label className={labelClasses}>{t('form.estimatedDuration')}</label>
                        <select
                            name="service_duration_id"
                            value={formData.service_duration_id}
                            onChange={handleInputChange}
                            className={inputClasses('service_duration_id')}
                        >
                            <option value="">{t('form.selectDuration')}</option>
                            <option value="1">{t('form.duration1')}</option>
                            <option value="2">{t('form.durationHalf')}</option>
                            <option value="3">{t('form.durationFull')}</option>
                            <option value="4">{t('form.durationUnsure')}</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Section 6: Spanish Classes (conditional) */}
            {formData.main_service === '2' && (
                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                    <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center">
                        <span className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-sm font-bold mr-3">6</span>
                        {t('form.section7')}
                    </h3>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div>
                            <p className="text-sm font-medium text-gray-700 mb-3">{t('form.classType')}</p>
                            <div className="space-y-2">
                                <label className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        name="spanish_survival"
                                        checked={formData.spanish_survival}
                                        onChange={handleInputChange}
                                        className="w-5 h-5 text-primary-darker rounded border-gray-300"
                                    />
                                    <span className="text-gray-700">{t('form.survival')}</span>
                                </label>
                                <label className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        name="spanish_daily"
                                        checked={formData.spanish_daily}
                                        onChange={handleInputChange}
                                        className="w-5 h-5 text-primary-darker rounded border-gray-300"
                                    />
                                    <span className="text-gray-700">{t('form.dailyLife')}</span>
                                </label>
                                <label className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        name="spanish_conversational"
                                        checked={formData.spanish_conversational}
                                        onChange={handleInputChange}
                                        className="w-5 h-5 text-primary-darker rounded border-gray-300"
                                    />
                                    <span className="text-gray-700">{t('form.conversational')}</span>
                                </label>
                            </div>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-700 mb-3">{t('form.modality')}</p>
                            <div className="space-y-2">
                                <label className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                                    <input
                                        type="radio"
                                        name="spanish_class_modality"
                                        value="1"
                                        checked={formData.spanish_class_modality === '1'}
                                        onChange={handleInputChange}
                                        className="w-5 h-5 text-primary-darker border-gray-300"
                                    />
                                    <span className="text-gray-700">{t('form.inPerson')}</span>
                                </label>
                                <label className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                                    <input
                                        type="radio"
                                        name="spanish_class_modality"
                                        value="2"
                                        checked={formData.spanish_class_modality === '2'}
                                        onChange={handleInputChange}
                                        className="w-5 h-5 text-primary-darker border-gray-300"
                                    />
                                    <span className="text-gray-700">{t('form.online')}</span>
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Section 7: Additional Message */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center">
                    <span className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-sm font-bold mr-3">7</span>
                    {t('form.section8')}
                </h3>
                <div>
                    <label className={labelClasses}>{t('form.additionalInfo')}</label>
                    <textarea
                        name="additional_message"
                        value={formData.additional_message}
                        onChange={handleInputChange}
                        rows={4}
                        placeholder={t('form.additionalPlaceholder')}
                        className={inputClasses('additional_message')}
                    ></textarea>
                </div>
            </div>

            {/* Section 8: Policies & Consent */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center">
                    <span className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-sm font-bold mr-3">8</span>
                    {t('form.section9')}
                </h3>
                <div className="space-y-4">
                    <label className={`flex items-start space-x-3 p-4 rounded-lg cursor-pointer transition-colors ${errors.accept_data_policy ? 'bg-red-50 border border-red-200' : 'bg-gray-50 hover:bg-gray-100'}`}>
                        <input
                            type="checkbox"
                            name="accept_data_policy"
                            checked={formData.accept_data_policy}
                            onChange={handleInputChange}
                            className="w-5 h-5 mt-0.5 text-primary-darker rounded border-gray-300"
                        />
                        <span className="text-gray-700">
                            {t('form.dataPolicy')} <span className="text-red-500">*</span>
                        </span>
                    </label>
                    <label className={`flex items-start space-x-3 p-4 rounded-lg cursor-pointer transition-colors ${errors.accept_contact ? 'bg-red-50 border border-red-200' : 'bg-gray-50 hover:bg-gray-100'}`}>
                        <input
                            type="checkbox"
                            name="accept_contact"
                            checked={formData.accept_contact}
                            onChange={handleInputChange}
                            className="w-5 h-5 mt-0.5 text-primary-darker rounded border-gray-300"
                        />
                        <span className="text-gray-700">
                            {t('form.contactConsent')} <span className="text-red-500">*</span>
                        </span>
                    </label>
                    <p className="text-sm text-gray-500 italic">{t('form.dataNotice')}</p>
                </div>
            </div>

            {/* Submit Button */}
            <button
                type="submit"
                disabled={!formData.accept_data_policy || !formData.accept_contact || isSubmitting}
                className={`w-full py-4 rounded-xl font-semibold text-lg transition-all duration-300 flex items-center justify-center ${
                    formData.accept_data_policy && formData.accept_contact && !isSubmitting
                        ? 'bg-gray-800 text-white hover:bg-gray-900 shadow-lg hover:shadow-xl'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
            >
                {isSubmitting ? (
                    <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        {t('form.sending')}
                    </>
                ) : (
                    <>👉 {t('form.submit')}</>
                )}
            </button>
        </form>
    );
};

export default ContactForm;
