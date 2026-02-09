import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { portalApi } from '../api/portalApi';
import { HeroSession } from '../../../core/ui/portal-sessions/HeroSession';
import { FeaturesSession } from '../../../core/ui/portal-sessions/FeaturesSession';
import { ModuleEmbedSession } from '../../../core/ui/portal-sessions/ModuleEmbedSession';
import { BannerSession } from '../../../core/ui/portal-sessions/BannerSession';
import { CardGridSession } from '../../../core/ui/portal-sessions/CardGridSession';
import { TestimonialsSession } from '../../../core/ui/portal-sessions/TestimonialsSession';
import { MenuSession } from '../../../core/ui/portal-sessions/MenuSession';
import { FooterSession } from '../../../core/ui/portal-sessions/FooterSession';
import { ChecklistSession } from '../../../core/ui/portal-sessions/ChecklistSession';
import { SplitContentSession } from '../../../core/ui/portal-sessions/SplitContentSession';
import { StatsSession } from '../../../core/ui/portal-sessions/StatsSession';
import { TeamSession } from '../../../core/ui/portal-sessions/TeamSession';
import { FooterMenuSession } from '../../../core/ui/portal-sessions/FooterMenuSession';

interface PageSession {
    id: string;
    session_type: string;
    fields: Array<{
        field_key: string;
        text_value: string;
    }>;
}

interface PortalPage {
    id: string;
    title: string;
    slug: string;
    sessions: PageSession[];
}

export const PortalRenderer: React.FC = () => {
    const { slug } = useParams<{ slug: string }>();
    const [page, setPage] = useState<PortalPage | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (slug) {
            portalApi.getPage(slug)
                .then((res: { data: PortalPage }) => setPage(res.data))
                .catch((err: any) => console.error(err))
                .finally(() => setLoading(false));
        }
    }, [slug]);

    if (loading) return null;
    if (!page) return <div className="p-20 text-center">Página não encontrada</div>;

    return (
        <main>
            {page.sessions?.map((session: PageSession) => {
                const fields = session.fields?.reduce((acc: any, f: any) => {
                    acc[f.field_key] = f.text_value;
                    return acc;
                }, {});

                switch (session.session_type) {
                    case 'menu':
                        const menuLinks = [];
                        for (let i = 1; i <= 4; i++) {
                            if (fields[`link_${i}_label`] && fields[`link_${i}_url`]) {
                                menuLinks.push({
                                    label: fields[`link_${i}_label`],
                                    url: fields[`link_${i}_url`]
                                });
                            }
                        }
                        return <MenuSession
                            key={session.id}
                            logoUrl={fields.logoUrl}
                            links={menuLinks}
                            ctaText={fields.ctaText}
                            ctaLink={fields.ctaLink}
                            bgColor={fields.bgColor}
                            textColor={fields.textColor}
                            btnColor={fields.btnColor}
                            btnTextColor={fields.btnTextColor}
                            fontFamily={fields.fontFamily}
                        />;
                    case 'checklist':
                        const checklistItems = [];
                        for (let i = 1; i <= 6; i++) {
                            if (fields[`item_${i}`]) checklistItems.push(fields[`item_${i}`]);
                        }
                        return <ChecklistSession key={session.id} {...fields} items={checklistItems} />;

                    case 'split-content':
                        return <SplitContentSession key={session.id} {...fields} />;

                    case 'stats':
                        const statItems = [];
                        for (let i = 1; i <= 4; i++) {
                            if (fields[`stat_${i}_number`]) {
                                statItems.push({
                                    number: fields[`stat_${i}_number`],
                                    label: fields[`stat_${i}_label`],
                                    description: fields[`stat_${i}_desc`]
                                });
                            }
                        }
                        return <StatsSession key={session.id} {...fields} stats={statItems} />;

                    case 'team':
                        const teamMembers = [];
                        for (let i = 1; i <= 6; i++) {
                            if (fields[`member_${i}_name`]) {
                                teamMembers.push({
                                    name: fields[`member_${i}_name`],
                                    role: fields[`member_${i}_role`],
                                    imageUrl: fields[`member_${i}_avatar`],
                                    bio: fields[`member_${i}_bio`],
                                    linkedinUrl: fields[`member_${i}_linkedin`]
                                });
                            }
                        }
                        return <TeamSession key={session.id} {...fields} members={teamMembers} />;

                    case 'footer-menu':
                        const footerCols = [];
                        for (let c = 1; c <= 3; c++) {
                            if (fields[`col_${c}_title`]) {
                                const links = [];
                                for (let l = 1; l <= 4; l++) {
                                    if (fields[`col_${c}_link_${l}_label`]) {
                                        links.push({
                                            label: fields[`col_${c}_link_${l}_label`],
                                            url: fields[`col_${c}_link_${l}_url`]
                                        });
                                    }
                                }
                                footerCols.push({ title: fields[`col_${c}_title`], links });
                            }
                        }
                        return <FooterMenuSession key={session.id} {...fields} columns={footerCols} />;

                    case 'hero':
                        return <HeroSession
                            key={session.id}
                            title={fields.title}
                            subtitle={fields.subtitle}
                            imageUrl={fields.imageUrl}
                            ctaText={fields.ctaText}
                            ctaLink={fields.ctaLink}
                            titleColor={fields.titleColor}
                            subtitleColor={fields.subtitleColor}
                            btnColor={fields.btnColor}
                            btnTextColor={fields.btnTextColor}
                            bgColor={fields.bgColor}
                            titleFont={fields.titleFont}
                            subtitleFont={fields.subtitleFont}
                            ctaFont={fields.ctaFont}
                        />;
                    case 'features':
                        const featItems = [
                            {
                                title: fields.feat1_title,
                                description: fields.feat1_desc,
                                icon: fields.feat1_icon,
                                iconColor: fields.feat1_iconColor,
                                titleFont: fields.feat1_titleFont,
                                descFont: fields.feat1_descFont
                            },
                            {
                                title: fields.feat2_title,
                                description: fields.feat2_desc,
                                icon: fields.feat2_icon,
                                iconColor: fields.feat2_iconColor,
                                titleFont: fields.feat2_titleFont,
                                descFont: fields.feat2_descFont
                            },
                            {
                                title: fields.feat3_title,
                                description: fields.feat3_desc,
                                icon: fields.feat3_icon,
                                iconColor: fields.feat3_iconColor,
                                titleFont: fields.feat3_titleFont,
                                descFont: fields.feat3_descFont
                            },
                        ].filter(i => i.title);
                        return <FeaturesSession
                            key={session.id}
                            title={fields.title}
                            titleColor={fields.titleColor}
                            cardBgColor={fields.cardBgColor}
                            titleFont={fields.titleFont}
                            items={featItems}
                        />;
                    case 'banner':
                        return <BannerSession
                            key={session.id}
                            {...fields}
                        />;
                    case 'card-grid':
                        const cardItems = [];
                        for (let i = 1; i <= 6; i++) {
                            if (fields[`card_${i}_title`]) {
                                cardItems.push({
                                    title: fields[`card_${i}_title`],
                                    description: fields[`card_${i}_desc`],
                                    icon: fields[`card_${i}_icon`],
                                    iconColor: fields[`card_${i}_iconColor`],
                                    titleColor: fields[`card_${i}_titleColor`],
                                    descColor: fields[`card_${i}_descColor`]
                                });
                            }
                        }
                        return <CardGridSession
                            key={session.id}
                            title={fields.title}
                            titleColor={fields.titleColor}
                            cardBgColor={fields.cardBgColor}
                            items={cardItems}
                        />;
                    case 'testimonials':
                        const testimItems = [];
                        for (let i = 1; i <= 6; i++) {
                            if (fields[`testim_${i}_name`]) {
                                testimItems.push({
                                    name: fields[`testim_${i}_name`],
                                    role: fields[`testim_${i}_role`],
                                    text: fields[`testim_${i}_text`],
                                    avatar: fields[`testim_${i}_avatar`],
                                    nameColor: fields[`testim_${i}_nameColor`],
                                    roleColor: fields[`testim_${i}_roleColor`],
                                    textColor: fields[`testim_${i}_textColor`]
                                });
                            }
                        }
                        return <TestimonialsSession
                            key={session.id}
                            title={fields.title}
                            titleColor={fields.titleColor}
                            cardBgColor={fields.cardBgColor}
                            items={testimItems}
                        />;
                    case 'footer':
                        const footerLinks = [];
                        for (let i = 1; i <= 4; i++) {
                            if (fields[`link_${i}_label`] && fields[`link_${i}_url`]) {
                                footerLinks.push({
                                    label: fields[`link_${i}_label`],
                                    url: fields[`link_${i}_url`]
                                });
                            }
                        }
                        return <FooterSession
                            key={session.id}
                            companyName={fields.companyName}
                            bgColor={fields.bgColor}
                            textColor={fields.textColor}
                            linkColor={fields.linkColor}
                            links={footerLinks}
                        />;
                    case 'module-embed':
                        return <ModuleEmbedSession
                            key={session.id}
                            title={fields.title}
                            moduleRoute={fields.route}
                        />;
                    default:
                        return null;
                }
            })}
        </main>
    );
};
