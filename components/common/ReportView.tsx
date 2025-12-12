import React, { useMemo } from 'react';
import DocumentTextIcon from '../icons/DocumentTextIcon';
import ClipboardListIcon from '../icons/ClipboardListIcon';
import CodeBracketIcon from '../icons/CodeBracketIcon';
import ChatBubbleLeftRightIcon from '../icons/ChatBubbleLeftRightIcon';
import SparklesIcon from '../icons/SparklesIcon';
import LightbulbIcon from '../icons/LightbulbIcon';


interface ReportViewProps {
    report: string;
}

const ReportView: React.FC<ReportViewProps> = ({ report }) => {
    
    const sections = useMemo(() => {
        if (!report) return [];
        return report.split('###').slice(1).map(section => {
            const [title, ...content] = section.split('\n');
            return {
                title: title.trim(),
                content: content.join('\n').trim()
            };
        });
    }, [report]);

    const getSectionDetails = (title: string): { icon: React.ReactNode; color: string } => {
        const lowerTitle = title.toLowerCase();
        if (lowerTitle.includes('cv analysis')) return { icon: <DocumentTextIcon />, color: 'text-blue-500' };
        if (lowerTitle.includes('mcq performance')) return { icon: <ClipboardListIcon />, color: 'text-purple-500' };
        if (lowerTitle.includes('coding challenge')) return { icon: <CodeBracketIcon />, color: 'text-orange-500' };
        if (lowerTitle.includes('ai interview')) return { icon: <ChatBubbleLeftRightIcon />, color: 'text-teal-500' };
        if (lowerTitle.includes('final recommendation')) return { icon: <SparklesIcon />, color: 'text-accent' };
        if (lowerTitle.includes('justification')) return { icon: <LightbulbIcon />, color: 'text-indigo-500' };
        return { icon: <DocumentTextIcon />, color: 'text-slate-500' };
    };
    
    const renderRecommendationBadge = (recommendation: string) => {
        const lowerRec = recommendation.toLowerCase().replace(/\*/g, ''); // Remove asterisks
        let bgColor = 'bg-slate-200';
        let textColor = 'text-slate-800';
        if (lowerRec.includes('strong hire') || lowerRec.includes('hire')) {
            bgColor = 'bg-green-100';
            textColor = 'text-green-800';
        } else if (lowerRec.includes('no hire')) {
            bgColor = 'bg-red-100';
            textColor = 'text-red-800';
        } else if (lowerRec.includes('borderline')) {
            bgColor = 'bg-yellow-100';
            textColor = 'text-yellow-800';
        }
        return <span className={`px-3 py-1 text-sm font-bold rounded-full ${bgColor} ${textColor}`}>{recommendation.replace(/\*/g, '')}</span>;
    }

    const renderSectionContent = (section: { title: string, content: string }) => {
        if (section.title.toLowerCase().includes('final recommendation')) {
            return renderRecommendationBadge(section.content);
        }

        const parts = section.content.split(/(\*\*.*?\*\*)/g).filter(part => part);

        return (
            <p className="text-sm text-slate-600 whitespace-pre-wrap">
                {parts.map((part, index) => {
                    if (part.startsWith('**') && part.endsWith('**')) {
                        return <strong key={index} className="font-bold text-slate-700">{part.slice(2, -2)}</strong>;
                    }
                    return part;
                })}
            </p>
        );
    }

    return (
        <div className="space-y-6 bg-slate-50/50 p-4 rounded-lg">
            {sections.map(({ title, content }, index) => {
                 const { icon, color } = getSectionDetails(title);
                 return (
                    <div key={index}>
                        <div className="flex items-center gap-3 mb-2">
                            <span className={color}>{icon}</span>
                            <h5 className="font-bold text-md text-slate-700">{title}</h5>
                        </div>
                        <div className="pl-9 border-l-2 border-slate-200 ml-2.5">
                           <div className="pl-5">
                             {renderSectionContent({title, content})}
                           </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default ReportView;