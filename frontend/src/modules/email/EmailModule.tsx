import { Routes, Route } from 'react-router-dom';
import { TemplateList } from './ui/TemplateList';
import { TemplateForm } from './ui/TemplateForm';
import { EmailLogs } from './ui/EmailLogs';
import { Blocklist } from './ui/Blocklist';
import { HeaderFooterList } from './ui/HeaderFooterList';
import { HeaderForm } from './ui/HeaderForm';
import { FooterForm } from './ui/FooterForm';
import { EmailSenderPage } from './ui/EmailSenderPage';

export const EmailModule = () => (
    <Routes>
        <Route index element={<EmailLogs />} />
        <Route path="templates" element={<TemplateList />} />
        <Route path="templates/new" element={<TemplateForm />} />
        <Route path="templates/:id" element={<TemplateForm />} />

        <Route path="styles" element={<HeaderFooterList />} />
        <Route path="headers/new" element={<HeaderForm />} />
        <Route path="headers/:id" element={<HeaderForm />} />
        <Route path="footers/new" element={<FooterForm />} />
        <Route path="footers/:id" element={<FooterForm />} />

        <Route path="blocklist" element={<Blocklist />} />
        <Route path="logs" element={<EmailLogs />} />
        <Route path="sender" element={<EmailSenderPage />} />
    </Routes>
);
