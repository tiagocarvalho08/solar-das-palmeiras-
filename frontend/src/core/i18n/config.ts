import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import { commonEn, commonPt } from './locales/common';
import { customizationEn, customizationPt } from '../../modules/customization/i18n/locales';
import { dbEditorEn, dbEditorPt } from '../../modules/dbeditor/i18n/locales';
import { auditEn, auditPt } from '../../modules/audit/i18n/locales';
import { addressEn, addressPt } from '../../modules/address/i18n/locales';
import { costCenterEn, costCenterPt } from '../../modules/cost-center/i18n/locales';
import { organizationalUnitEn, organizationalUnitPt } from '../../modules/organizational-unit/i18n/locales';
import { dashboardEn, dashboardPt } from '../../modules/dashboard/i18n/locales';
import { usersEn, usersPt } from '../../modules/users/i18n/locales';
import { configurationLocales } from '../../modules/configuration/i18n/locales';
import { tasksEn, tasksPt } from '../../modules/tasks/i18n/locales';
import { notificationsEn, notificationsPt } from '../../modules/notifications/i18n/locales';
import { searchEn, searchPt } from '../../modules/search/i18n/locales';

// Module translations will be added here
export const resources = {
    en: {
        common: commonEn,
        customization: customizationEn,
        dbeditor: dbEditorEn,
        audit: auditEn,
        address: addressEn,
        costCenter: costCenterEn,
        organizationalUnit: organizationalUnitEn,
        dashboard: dashboardEn,
        users: usersEn,
        configuration: configurationLocales.en,
        tasks: tasksEn,
        notifications: notificationsEn,
        search: searchEn,
    },
    pt: {
        common: commonPt,
        customization: customizationPt,
        dbeditor: dbEditorPt,
        audit: auditPt,
        address: addressPt,
        costCenter: costCenterPt,
        organizationalUnit: organizationalUnitPt,
        dashboard: dashboardPt,
        users: usersPt,
        configuration: configurationLocales.pt,
        tasks: tasksPt,
        notifications: notificationsPt,
        search: searchPt,
    },
} as const;

i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources,
        defaultNS: 'common',
        lng: 'pt',
        fallbackLng: 'pt',
        interpolation: {
            escapeValue: false, // react already safes from xss
        },
    });

export default i18n;
