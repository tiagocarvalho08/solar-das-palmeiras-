import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('blog_settings')
export class BlogSetting extends BaseEntity {
    @Column({ default: 'Nosso Blog' })
    title: string;

    @Column({ type: 'text', nullable: true })
    subtitle: string;

    @Column({ name: 'footer_text', type: 'text', nullable: true })
    footerText: string;

    @Column({ default: 'simple' })
    layout: string; // 'simple' | 'left-menu'

    @Column({ name: 'h1_size', default: '3rem' })
    h1Size: string;

    @Column({ name: 'h1_font', default: 'Inter' })
    h1Font: string;

    @Column({ name: 'h1_color', default: '#111827' })
    h1Color: string;

    @Column({ name: 'h2_size', default: '2rem' })
    h2Size: string;

    @Column({ name: 'h2_font', default: 'Inter' })
    h2Font: string;

    @Column({ name: 'h2_color', default: '#1f2937' })
    h2Color: string;

    @Column({ name: 'h3_size', default: '1.5rem' })
    h3Size: string;

    @Column({ name: 'h3_font', default: 'Inter' })
    h3Font: string;

    @Column({ name: 'h3_color', default: '#374151' })
    h3Color: string;

    @Column({ name: 'text_font', default: 'Inter' })
    textFont: string;

    @Column({ name: 'text_size', default: '1.125rem' })
    textSize: string;

    @Column({ name: 'text_color', default: '#4b5563' })
    textColor: string;

    @Column({ name: 'bg_color', default: '#f9fafb' })
    bgColor: string;

    @Column({ name: 'hero_bg_color', default: '#ffffff' })
    heroBgColor: string;

    @Column({ name: 'footer_bg_color', default: '#ffffff' })
    footerBgColor: string;

    @Column({ name: 'menu_bg_color', default: '#ffffff' })
    menuBgColor: string;
}
