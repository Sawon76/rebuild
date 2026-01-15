
import React, { useState } from 'react';
import { Card } from './ui/Card';
import { MonthlyStats } from '../types';
import { DollarSign, Save, ChevronUp, ChevronDown } from 'lucide-react';

interface BudgetProps {
  stats: MonthlyStats;
  currentDate: Date;
  onSetBudget: (amount: number) => void;
  currencySymbol: string;
}

const formatCompactNumber = (num: number) => {
  if (Math.abs(num) >= 1000000) {
    return new Intl.NumberFormat('en-US', {
      notation: "compact",
      maximumFractionDigits: 2
    }).format(num);
  }
  return num.toLocaleString('en-US', { maximumFractionDigits: 2 });
};

export const Budget: React.FC<BudgetProps> = ({ stats, currentDate, onSetBudget, currencySymbol }) => {
  const [budgetInput, setBudgetInput] = useState(stats.budgetLimit.toString());
  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
  const percentUsed = stats.budgetLimit > 0 ? Math.min((stats.totalSpent / (stats.budgetLimit + stats.rollover)) * 100, 100) : 0;

  const handleSave = () => {
      onSetBudget(parseFloat(budgetInput) || 0);
  };
  
  const adjustBudget = (delta: number) => {
    const current = parseFloat(budgetInput) || 0;
    const next = Math.max(0, current + delta);
    setBudgetInput(next.toString());
  };

  const displayedBalance = `${currencySymbol}${formatCompactNumber(stats.balance)}`;
  
  // Dynamic font sizing based on character length for SVG text (in SVG units)
  const getSvgFontSize = (length: number) => {
      if (length > 13) return '2.5px';
      if (length > 10) return '3px';
      if (length > 8) return '3.5px';
      if (length > 6) return '4px';
      return '4.5px'; 
  };

  return (
    <div className="space-y-6 pb-24 animate-fade-in">
       <div className="px-2">
          <h1 className="text-2xl font-bold text-finova-text dark:text-white">Budget Settings</h1>
          <p className="text-finova-textLight dark:text-gray-400 text-sm mt-1">{monthName}</p>
      </div>

      {/* Budget Editor */}
      <Card>
          <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Monthly Budget Limit</label>
          <div className="flex gap-4">
              <div className="relative flex-1 group">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">{currencySymbol}</span>
                  <input 
                    type="number"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-900 rounded-xl py-3 pl-10 pr-8 font-semibold text-finova-text dark:text-white focus:outline-none focus:ring-2 focus:ring-finova-main/20"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                            type="button" 
                            onClick={() => adjustBudget(10)}
                            className="text-gray-400 hover:text-finova-main transition-colors p-0.5 hover:bg-gray-200 dark:hover:bg-gray-800 rounded active:scale-90"
                        >
                            <ChevronUp size={12} />
                        </button>
                        <button 
                            type="button" 
                            onClick={() => adjustBudget(-10)}
                            className="text-gray-400 hover:text-finova-main transition-colors p-0.5 hover:bg-gray-200 dark:hover:bg-gray-800 rounded active:scale-90"
                        >
                            <ChevronDown size={12} />
                        </button>
                   </div>
              </div>
              <button 
                onClick={handleSave}
                className="bg-finova-text dark:bg-gray-700 text-white px-6 rounded-xl font-medium shadow-md active:scale-95 transition-transform"
              >
                  Save
              </button>
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-3">
              This amount is added to any savings rolled over from previous months.
          </p>
      </Card>

      {/* Visualizer */}
      <div className="px-2">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center justify-center text-center">
             <div className="relative w-40 h-40 mb-6 flex-shrink-0">
                 <svg className="w-full h-full" viewBox="0 0 36 36">
                    <path
                        className="text-gray-100 dark:text-gray-700"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                    />
                    <path
                        className="text-finova-main transition-all duration-1000 ease-out"
                        strokeDasharray={`${percentUsed}, 100`}
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                    />
                    
                    {/* SVG Text Overlay - Scales perfectly with SVG */}
                    <text 
                        x="18" 
                        y="14" 
                        textAnchor="middle" 
                        className="text-[2.5px] fill-gray-400 dark:fill-gray-500 font-medium" 
                        dominantBaseline="middle"
                    >
                        Remaining
                    </text>
                    <text 
                        x="18" 
                        y="20" 
                        textAnchor="middle" 
                        className="font-bold fill-finova-text dark:fill-white" 
                        dominantBaseline="middle"
                        style={{ fontSize: getSvgFontSize(displayedBalance.length) }}
                    >
                        {displayedBalance}
                    </text>
                </svg>
             </div>
             
             <div className="w-full space-y-3">
                 <div className="flex justify-between text-sm">
                     <span className="text-gray-500 dark:text-gray-400">Monthly Limit</span>
                     <span className="font-semibold dark:text-gray-200">{currencySymbol}{formatCompactNumber(stats.budgetLimit)}</span>
                 </div>
                 <div className="flex justify-between text-sm">
                     <span className="text-gray-500 dark:text-gray-400">Rollover</span>
                     <span className={`${stats.rollover >= 0 ? 'text-green-500' : 'text-red-500'} font-semibold`}>
                         {stats.rollover >= 0 ? '+' : ''}{currencySymbol}{formatCompactNumber(stats.rollover)}
                     </span>
                 </div>
                 <div className="w-full h-px bg-gray-100 dark:bg-gray-700 my-2"></div>
                 <div className="flex justify-between text-sm">
                     <span className="text-gray-500 dark:text-gray-400">Total Available</span>
                     <span className="font-bold text-finova-main">{currencySymbol}{formatCompactNumber(stats.budgetLimit + stats.rollover)}</span>
                 </div>
             </div>
        </div>
      </div>
    </div>
  );
};
