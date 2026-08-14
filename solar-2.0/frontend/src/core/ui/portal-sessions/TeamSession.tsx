import React, { useEffect } from 'react';
import { loadFont } from '../FontSelector';
import { Linkedin } from 'lucide-react';

interface TeamMember {
    name: string;
    role: string;
    imageUrl?: string;
    bio?: string;
    linkedinUrl?: string;
}

interface TeamSessionProps {
    members: TeamMember[];
    cardBgColor?: string;
    nameColor?: string;
    roleColor?: string;
    fontFamily?: string;
}

export const TeamSession: React.FC<TeamSessionProps> = ({
    members = [],
    cardBgColor = '#ffffff',
    nameColor = '#1f2937',
    roleColor = '#2563eb',
    fontFamily = 'Inter'
}) => {
    useEffect(() => {
        if (fontFamily) loadFont(fontFamily);
    }, [fontFamily]);

    return (
        <section className="py-20 px-4 md:px-8 bg-gray-50/50">
            <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {members.map((member, index) => (
                    <div
                        key={index}
                        className="group relative overflow-hidden rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300"
                        style={{ backgroundColor: cardBgColor }}
                    >
                        {/* Image */}
                        <div className="aspect-[4/5] w-full overflow-hidden">
                            <img
                                src={member.imageUrl || `https://ui-avatars.com/api/?name=${member.name}&size=500`}
                                alt={member.name}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                            />
                        </div>

                        {/* Text Info */}
                        <div className="p-6 text-center relative z-10 bg-white">
                            <h3
                                className="text-xl font-bold mb-1"
                                style={{ color: nameColor, fontFamily: fontFamily }}
                            >
                                {member.name}
                            </h3>
                            <p
                                className="text-sm font-semibold uppercase tracking-wider"
                                style={{ color: roleColor, fontFamily: fontFamily }}
                            >
                                {member.role}
                            </p>
                        </div>

                        {/* Hover Overlay */}
                        <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center p-8 opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-center">
                            <h3
                                className="text-xl font-bold mb-1 text-white"
                                style={{ fontFamily: fontFamily }}
                            >
                                {member.name}
                            </h3>
                            <p className="text-sm font-medium text-blue-400 mb-4 uppercase">{member.role}</p>

                            {member.bio && (
                                <p className="text-gray-300 text-sm mb-6 leading-relaxed">
                                    {member.bio}
                                </p>
                            )}

                            {member.linkedinUrl && (
                                <a
                                    href={member.linkedinUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                                >
                                    <Linkedin className="w-5 h-5" />
                                </a>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
};
