import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BlogSetting } from './entities/blog-setting.entity';

@Injectable()
export class BlogSettingsService {
    constructor(
        @InjectRepository(BlogSetting)
        private readonly settingsRepository: Repository<BlogSetting>,
    ) {}

    async getSettings(): Promise<BlogSetting> {
        let settings = await this.settingsRepository.findOne({ where: {} });
        
        if (!settings) {
            // Criar padrão se não existir
            settings = this.settingsRepository.create({
                title: 'Nosso Blog',
                layout: 'simple',
                h1Size: '3rem',
                h1Font: 'Inter',
                h1Color: '#111827',
                h2Size: '2rem',
                h2Font: 'Inter',
                h2Color: '#1f2937',
                h3Size: '1.5rem',
                h3Font: 'Inter',
                h3Color: '#374151',
                textFont: 'Inter',
                textSize: '1.125rem',
                textColor: '#4b5563',
                bgColor: '#f9fafb',
                heroBgColor: '#ffffff',
                footerBgColor: '#ffffff',
                menuBgColor: '#ffffff'
            });
            await this.settingsRepository.save(settings);
        }
        
        return settings;
    }

    async updateSettings(dto: Partial<BlogSetting>): Promise<BlogSetting> {
        const settings = await this.getSettings();
        Object.assign(settings, dto);
        return this.settingsRepository.save(settings);
    }
}
