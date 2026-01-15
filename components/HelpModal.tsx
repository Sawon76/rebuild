
import React from 'react';
import { X, BookOpen, Target, PiggyBank, Handshake, PieChart, ShieldCheck } from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const sections = [
    {
      title: "Setting Your Budget",
      icon: <Target size={20} className="text-blue-500" />,
      content: "On the Home Dashboard, look for the 'Total Available' card. Tap the 'Budget' amount (in the small grid inside the card) to set or update your monthly spending limit."
    },
    {
      title: "Adding Expenses",
      icon: <BookOpen size={20} className="text-finova-main" />,
      content: "Tap the '+ New' button on the Home screen to add a transaction. You can toggle frequency from 'One-time' to Daily/Monthly to create recurring subscriptions."
    },
    {
      title: "Side Budgets",
      icon: <PiggyBank size={20} className="text-purple-500" />,
      content: "Navigate to the 'Planning' tab and select 'Side Budgets'. These are isolated funds (e.g., for a Trip or Event) that don't affect your main monthly budget rollover. You can allocate a specific amount and track expenses against it."
    },
    {
      title: "Managing Debts",
      icon: <Handshake size={20} className="text-orange-500" />,
      content: "In the 'Planning' tab, select 'Debts'. Use 'I Lent' to track money others owe you (Assets) and 'I Borrowed' for money you owe (Liabilities). Settling a debt automatically records a transaction to update your balance."
    },
    {
      title: "Analytics",
      icon: <PieChart size={20} className="text-green-500" />,
      content: "The Analytics tab provides a visual breakdown of your spending by category and a trend view of your expenses over the week, month, or year."
    }
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4">
      <div className="bg-white/95 dark:bg-gray-900/95 w-full max-w-md max-h-[85vh] rounded-[2.5rem] shadow-2xl overflow-hidden backdrop-blur-2xl border border-white/20 dark:border-white/10 flex flex-col animate-pop">
        <div className="p-6 border-b border-gray-200/50 dark:border-gray-800/50 flex justify-between items-center">
            <h2 className="text-xl font-bold text-finova-text dark:text-white flex items-center gap-2">
                <BookOpen size={24} className="text-finova-main" /> User Guide
            </h2>
            <button onClick={onClose} className="p-2 bg-gray-100/50 dark:bg-gray-800/50 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                <X size={20} className="text-gray-600 dark:text-gray-300" />
            </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar">
            {sections.map((section, index) => (
                <div key={index} className="space-y-2">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-gray-100 dark:bg-gray-800 rounded-xl">
                            {section.icon}
                        </div>
                        <h3 className="font-bold text-finova-text dark:text-white">{section.title}</h3>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed pl-12">
                        {section.content}
                    </p>
                </div>
            ))}
             <div className="mt-4 pt-6 border-t border-gray-200/50 dark:border-gray-800/50">
                 <div className="flex items-center gap-2 mb-2">
                    <ShieldCheck size={16} className="text-finova-main" />
                    <h3 className="font-bold text-finova-text dark:text-white text-sm">Data Privacy</h3>
                 </div>
                 <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                     Your financial data is stored securely in your private Google Drive (App Data folder). No one else has access to it.
                 </p>
            </div>
        </div>
      </div>
    </div>
  );
};
