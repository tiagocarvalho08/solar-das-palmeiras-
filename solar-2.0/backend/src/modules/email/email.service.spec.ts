/** Última modificação: 2026-04-22 14:43 */
import { ConfigurationService } from '../configuration/configuration.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EmailTemplate } from './email-template.entity';
import { EmailHeader } from './email-header.entity';
import { EmailFooter } from './email-footer.entity';
import { EmailLog } from './email-log.entity';
import { EmailBlocklist } from './email-blocklist.entity';
import { AuditService } from '../audit/audit.service';

describe('EmailService (Rendering Logic)', () => {
  let service: EmailService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailService,
        { provide: ConfigurationService, useValue: {} },
        { provide: getRepositoryToken(EmailTemplate), useValue: {} },
        { provide: getRepositoryToken(EmailHeader), useValue: {} },
        { provide: getRepositoryToken(EmailFooter), useValue: {} },
        { provide: getRepositoryToken(EmailLog), useValue: {} },
        { provide: getRepositoryToken(EmailBlocklist), useValue: {} },
        { provide: AuditService, useValue: {} },
      ],
    }).compile();

    service = module.get<EmailService>(EmailService);
  });

  describe('wrapHtml', () => {
    it('should wrap simple content in standard HTML boilerplate', () => {
      const content = '<p>Hello World</p>';
      const subject = 'Test Support';
      const wrapped = (service as any).wrapHtml(content, subject);

      expect(wrapped).toContain('<!DOCTYPE html>');
      expect(wrapped).toContain('<title>Test Support</title>');
      expect(wrapped).toContain('<div class="container">');
      expect(wrapped).toContain(content);
    });

    it('should not wrap if content already has html/body tags', () => {
      const content = '<html><body>Hello</body></html>';
      const wrapped = (service as any).wrapHtml(content, 'Subject');
      expect(wrapped).toBe(content);
    });
  });

  describe('generatePlainText', () => {
    it('should strip HTML tags and handle line breaks', () => {
      const html = '<h1>Title</h1><p>Paragraph 1<br>Line 2</p><ul><li>Item 1</li></ul>';
      const text = (service as any).generatePlainText(html);
      
      expect(text).toContain('Title');
      expect(text).toContain('Paragraph 1');
      expect(text).toContain('Line 2');
      expect(text).toContain('- Item 1');
      expect(text).not.toContain('<p>');
    });

    it('should decode basic entities', () => {
      const html = 'Price &amp; Value &nbsp; &gt; 10';
      const text = (service as any).generatePlainText(html);
      expect(text).toBe('Price & Value   > 10');
    });
  });
});
