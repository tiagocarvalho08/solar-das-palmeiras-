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
import { usersEn, usersPt } from '../../modules/users/i18n/locales';
import { configurationLocales } from '../../modules/configuration/i18n/locales';
import { authLocales } from '../../modules/auth/i18n/locales';
import { notificationsEn, notificationsPt } from '../../modules/notifications/i18n/locales';
import { searchEn, searchPt } from '../../modules/search/i18n/locales';
import { homeEn, homePt } from '../../modules/home/i18n/locales';
import { apisEn, apisPt } from '../../modules/apis/i18n/locales';
import { permissionsEn, permissionsPt } from '../../modules/permissions/i18n/permissions';
import { emailLocales } from '../../modules/email/i18n/locales';
import { driveEn, drivePt } from '../../modules/drive/i18n/locales';
import { kanbanEn, kanbanPt } from '../../modules/kanban/i18n/locales';
import { portalEn, portalPt } from '../../modules/portal/i18n/locales';
import { blogLocales } from '../../modules/blog/i18n/locales';

import { backgroundJobsEn, backgroundJobsPt } from '../../modules/core/background-jobs/i18n/locales';
import { dumontEn, dumontPt } from '../../modules/dumont/i18n/locales';
import { salespilotEn, salespilotPt } from '../../modules/salespilot/i18n/locales';
import { aiAssessmentEn, aiAssessmentPt } from '../../modules/ai-assessment/i18n/locales';
import { sftpTranslations } from '../../modules/sftp-import/i18n/locales';
import { aiAgentsEn, aiAgentsPt } from '../../modules/ai-agents/i18n/locales';
import { flvEn, flvPt } from '../../modules/flv/i18n/locales';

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
        users: usersEn,
        configuration: configurationLocales.en,
        auth: authLocales.en,
        notifications: notificationsEn,
        search: searchEn,
        home: homeEn,
        apis: apisEn,
        permissions: permissionsEn,
        email: emailLocales.en,
        drive: driveEn,
        kanban: kanbanEn,
        portal: portalEn,
        blog: blogLocales.en,

        'background-jobs': backgroundJobsEn,
        dumont: dumontEn,
        salespilot: salespilotEn,
        ai_assessment: aiAssessmentEn,
        sftp: sftpTranslations.pt,
        ai_agents: aiAgentsEn,
        flv: flvEn,
    },
    pt: {
        common: commonPt,
        customization: customizationPt,
        dbeditor: dbEditorPt,
        audit: auditPt,
        address: addressPt,
        costCenter: costCenterPt,
        organizationalUnit: organizationalUnitPt,
        users: usersPt,
        configuration: configurationLocales.pt,
        auth: authLocales.pt,
        notifications: notificationsPt,
        search: searchPt,
        home: homePt,
        apis: apisPt,
        permissions: permissionsPt,
        email: emailLocales.pt,
        drive: drivePt,
        kanban: kanbanPt,
        portal: portalPt,
        blog: blogLocales.pt,

        'background-jobs': backgroundJobsPt,
        dumont: dumontPt,
        salespilot: salespilotPt,
        ai_assessment: aiAssessmentPt,
        sftp: sftpTranslations.pt,
        ai_agents: aiAgentsPt,
        flv: flvPt,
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
