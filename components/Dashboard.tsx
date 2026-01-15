
import React, { useState } from 'react';
import { Card } from './ui/Card';
import { MonthlyStats, Expense, UserProfile, RecurringTransaction, SideBudget, DebtItem } from '../types';
import { ArrowLeft, ArrowRight, Plus, TrendingDown, Layers, Wallet, Trash2, Edit2, Repeat, CheckSquare, X, Check, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { AddExpenseModal } from './AddExpenseModal';
import { RecurringManager } from './RecurringManager';
import { FlickeringGrid } from './ui/FlickeringGrid';
import { HyperText } from './ui/HyperText';

interface DashboardProps {
  stats: MonthlyStats;
  expenses: Expense[];
  currentDate: Date;
  profile: UserProfile;
  recurringRules?: RecurringTransaction[];
  sideBudgets?: SideBudget[];
  debts?: DebtItem[];
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onAddExpense: (data: any, isRecurringRule: boolean) => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
  onBulkDeleteExpenses: (ids: string[]) => void;
  onSetBudget: (amount: number) => void;
  
  // Recurring Handlers
  onToggleRecurring?: (id: string, status: boolean) => void;
  onSkipRecurring?: (id: string, date: string) => void;
  onDeleteRecurringRule?: (id: string) => void;

  // Side Budget Handlers (Keeping in interface for compatibility but unused)
  onSaveSideBudget?: (budget: SideBudget) => void;
  onDeleteSideBudget?: (id: string) => void;

  // Debt Handlers (Keeping in interface for compatibility but unused)
  onSaveDebt?: (debt: DebtItem) => void;
  onDeleteDebt?: (id: string) => void;
  onSettleDebt?: (debt: DebtItem) => void;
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

export const Dashboard: React.FC<DashboardProps> = ({ 
  stats, 
  expenses, 
  currentDate, 
  profile,
  recurringRules = [],
  sideBudgets = [], // kept for prop compatibility but unused in logic
  debts = [], 
  onPrevMonth, 
  onNextMonth, 
  onAddExpense, 
  onEditExpense, 
  onDeleteExpense, 
  onBulkDeleteExpenses,
  onToggleRecurring,
  onSkipRecurring,
  onDeleteRecurringRule,
  onSetBudget
  // Unused handlers removed from destructuring to avoid warnings, but they exist in props
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRecurringMgrOpen, setIsRecurringMgrOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState<Expense | undefined>(undefined);
  
  // Budget Modal
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [newBudgetAmount, setNewBudgetAmount] = useState('');

  // Bulk Selection State
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
  const avatarUrl = profile.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name || 'User')}&background=random&size=512`;
  const currency = profile.currencySymbol || '$';
  const shortName = profile.name ? profile.name.split(' ')[0] : '';

  // Calculate Outstanding Debts
  const outstandingLent = debts
    .filter(d => d.type === 'LEND' && !d.isSettled)
    .reduce((sum, d) => sum + d.amount, 0);

  const outstandingBorrowed = debts
    .filter(d => d.type === 'BORROW' && !d.isSettled)
    .reduce((sum, d) => sum + d.amount, 0);

  const handleOpenAdd = () => {
    setExpenseToEdit(undefined);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (expense: Expense) => {
    setExpenseToEdit(expense);
    setIsModalOpen(true);
  };

  const handleModalSave = (data: any, isRecurringRule: boolean) => {
    onAddExpense(data, isRecurringRule);
    setIsModalOpen(false);
  };
  
  const handleBudgetSave = (e: React.FormEvent) => {
      e.preventDefault();
      onSetBudget(parseFloat(newBudgetAmount) || 0);
      setIsBudgetModalOpen(false);
  };

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const exitSelectionMode = () => {
      setSelectionMode(false);
      setSelectedIds(new Set());
  };

  const handleBulkDelete = () => {
      if (selectedIds.size === 0) return;
      onBulkDeleteExpenses(Array.from(selectedIds));
      exitSelectionMode();
  };
  
  // Dynamic Font Size for Main Balance (Adjusted for smaller card)
  const balanceString = `${currency}${formatCompactNumber(stats.balance)}`;
  const getBalanceSize = (len: number) => {
      if (len > 12) return 'text-2xl';
      if (len > 9) return 'text-3xl';
      return 'text-4xl';
  };

  return (
    <div className="space-y-6 pb-24 animate-fade-in">
      {/* Header with Month Nav */}
      <div className="flex justify-between items-center px-2">
        <div className="flex items-center gap-2 sm:gap-3">
            <button onClick={onPrevMonth} className="p-2 rounded-full hover:bg-white/50 dark:hover:bg-gray-800/50 transition-colors backdrop-blur-sm active:scale-90 duration-200">
                <ArrowLeft size={20} className="text-finova-text dark:text-white" />
            </button>
            <div className="text-center group cursor-default">
                <h2 className="text-lg font-bold text-finova-text dark:text-white leading-none whitespace-nowrap transition-transform group-hover:scale-105">{monthName}</h2>
                <p className="text-[10px] text-finova-textLight dark:text-gray-400 font-medium uppercase tracking-wider mt-1">Overview</p>
            </div>
            <button onClick={onNextMonth} className="p-2 rounded-full hover:bg-white/50 dark:hover:bg-gray-800/50 transition-colors backdrop-blur-sm active:scale-90 duration-200">
                <ArrowRight size={20} className="text-finova-text dark:text-white" />
            </button>
        </div>
        <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-finova-text dark:text-white">{shortName}</span>
            <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden border-2 border-white dark:border-gray-800 shadow-sm flex-shrink-0 transition-transform hover:scale-105">
                <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
            </div>
        </div>
      </div>

      {/* Main Balance Card (Credit Card Style) - Reduced Size */}
      <div 
        className="relative overflow-hidden rounded-[2rem] p-6 text-white shadow-xl shadow-teal-900/30 dark:shadow-teal-900/40 isolate transition-transform duration-500 hover:scale-[1.02] cursor-default group transform-gpu"
        style={{ WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}
      >
         {/* Main Gradient - Teal/Green Palette */}
         <div className="absolute inset-0 bg-gradient-to-br from-[#004c54] via-[#007f80] to-[#41d6c3] z-0 transition-all duration-1000 group-hover:scale-110"></div>
         
         {/* Flickering Grid Overlay */}
         <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
            <FlickeringGrid
              className="z-0 absolute inset-0 size-full"
              squareSize={4}
              gridGap={6}
              color="#FFFFFF"
              maxOpacity={0.3}
              flickerChance={0.1}
            />
         </div>

         {/* Light Reflections / Streaks */}
         <div className="absolute -top-[50%] right-[10%] w-[20%] h-[200%] bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-[-30deg] blur-sm pointer-events-none"></div>
         
         {/* Ambient Glow */}
         <div className="absolute bottom-[-20%] left-[-10%] w-[60%] h-[60%] bg-teal-400/30 blur-3xl rounded-full pointer-events-none"></div>

         <div className="relative z-10 flex flex-col gap-4">
            <div>
                <p className="opacity-80 text-xs font-medium mb-1 tracking-wide">Total Available</p>
                <h2 className={`${getBalanceSize(balanceString.length)} font-bold tracking-tight transition-all drop-shadow-md`}>
                  <HyperText text={balanceString} />
                </h2>
            </div>
          
            <div className="grid grid-cols-3 gap-2 p-2 bg-white/10 backdrop-blur-md rounded-xl border border-white/20 transition-all hover:bg-white/15">
                <div 
                    onClick={() => { setNewBudgetAmount(stats.budgetLimit.toString()); setIsBudgetModalOpen(true); }}
                    className="cursor-pointer hover:bg-white/20 rounded-lg p-1 -m-1 transition-colors group/budget"
                >
                    <p className="text-[10px] opacity-70 mb-0.5 flex items-center gap-1">
                        Budget <Edit2 size={8} className="opacity-70 group-hover/budget:opacity-100" />
                    </p>
                    <p className="font-semibold text-xs">{currency}{formatCompactNumber(stats.budgetLimit)}</p>
                </div>
                <div>
                    <p className="text-[10px] opacity-70 mb-0.5">Rollover</p>
                    <p className="font-semibold text-xs flex items-center gap-1">
                        {stats.rollover >= 0 ? '+' : ''}{currency}{formatCompactNumber(stats.rollover)}
                    </p>
                </div>
                <div>
                    <p className="text-[10px] opacity-70 mb-0.5">Spent</p>
                    <p className="font-semibold text-xs">-{currency}{formatCompactNumber(stats.totalSpent)}</p>
                </div>
            </div>

            {/* Assets & Liabilities Row */}
            <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 bg-black/20 backdrop-blur-md rounded-xl border border-white/10 flex items-center justify-between transition-colors hover:bg-black/30">
                    <div>
                        <p className="text-[9px] text-emerald-200 font-medium mb-0.5 uppercase tracking-wide">To Receive</p>
                        <p className="font-bold text-xs">{currency}{formatCompactNumber(outstandingLent)}</p>
                    </div>
                    <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-300">
                        <ArrowDownLeft size={14} />
                    </div>
                </div>
                <div className="p-2.5 bg-black/20 backdrop-blur-md rounded-xl border border-white/10 flex items-center justify-between transition-colors hover:bg-black/30">
                    <div>
                        <p className="text-[9px] text-orange-200 font-medium mb-0.5 uppercase tracking-wide">To Pay</p>
                        <p className="font-bold text-xs">{currency}{formatCompactNumber(outstandingBorrowed)}</p>
                    </div>
                    <div className="w-6 h-6 rounded-full bg-orange-500/20 flex items-center justify-center text-orange-300">
                        <ArrowUpRight size={14} />
                    </div>
                </div>
            </div>
         </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-4 px-1">
         <Card className="!p-5 flex items-center gap-4 hover:scale-105 active:scale-100 transition-all cursor-default">
             <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-2xl">
                 <TrendingDown size={22} />
             </div>
             <div>
                 <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Spent</p>
                 <p className="font-bold text-lg text-finova-text dark:text-white">{currency}{formatCompactNumber(stats.totalSpent)}</p>
             </div>
         </Card>
         <Card className="!p-5 flex items-center gap-4 hover:scale-105 active:scale-100 transition-all cursor-default">
             <div className="p-3 bg-teal-50 dark:bg-teal-900/20 text-finova-main rounded-2xl">
                 <Layers size={22} />
             </div>
             <div>
                 <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Saved</p>
                 <p className="font-bold text-lg text-finova-text dark:text-white">{currency}{formatCompactNumber(stats.budgetLimit + stats.rollover - stats.totalSpent)}</p>
             </div>
         </Card>
      </div>

      {/* Expenses List */}
      <div>
        <div className="flex justify-between items-center mb-4 px-2">
            {selectionMode ? (
                <div className="flex items-center gap-2 w-full bg-white/50 dark:bg-gray-800/50 p-2 rounded-xl backdrop-blur-sm animate-pop">
                    <span className="text-sm font-semibold text-finova-text dark:text-white ml-2">{selectedIds.size} Selected</span>
                    <div className="flex-1"></div>
                    {selectedIds.size > 0 && (
                        <button 
                            onClick={handleBulkDelete}
                            className="flex items-center gap-1 text-white bg-red-500 px-3 py-1.5 rounded-lg text-xs font-medium shadow-md hover:bg-red-600 transition-colors active:scale-95"
                        >
                            <Trash2 size={14} /> Delete
                        </button>
                    )}
                    <button 
                        onClick={exitSelectionMode}
                        className="p-1.5 bg-gray-200 dark:bg-gray-700 rounded-lg active:scale-90 transition-transform"
                    >
                        <X size={16} className="text-gray-500 dark:text-gray-300" />
                    </button>
                </div>
            ) : (
                <>
                <h3 className="text-finova-text dark:text-white font-bold text-lg">Transactions</h3>
                <div className="flex gap-2">
                    <button
                        onClick={() => setSelectionMode(true)}
                        className="flex items-center justify-center w-10 h-10 rounded-full text-gray-500 dark:text-gray-400 hover:text-finova-main hover:bg-gray-100 dark:hover:bg-gray-800 transition-all active:scale-90"
                        title="Select Items"
                    >
                        <CheckSquare size={18} />
                    </button>
                    <button
                        onClick={() => setIsRecurringMgrOpen(true)}
                        className="flex items-center justify-center w-10 h-10 rounded-full text-gray-500 dark:text-gray-400 hover:text-finova-main hover:bg-gray-100 dark:hover:bg-gray-800 transition-all active:scale-90"
                    >
                        <Repeat size={18} />
                    </button>
                    <button 
                        onClick={handleOpenAdd}
                        className="flex items-center gap-1 bg-finova-main hover:bg-finova-main/90 text-white text-sm font-medium px-4 h-10 rounded-full shadow-lg shadow-teal-500/30 dark:shadow-none hover:scale-105 active:scale-95 transition-all ml-1"
                    >
                        <Plus size={18} /> New
                    </button>
                </div>
                </>
            )}
        </div>

        {expenses.length === 0 ? (
            <div className="text-center py-16 opacity-50 bg-white/30 dark:bg-gray-800/30 rounded-3xl border border-dashed border-gray-300 dark:border-gray-700">
                <Wallet size={48} className="mx-auto mb-3 text-gray-400 animate-bounce-slow" />
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">No expenses yet</p>
            </div>
        ) : (
            <div className="space-y-3 pb-8">
            {expenses.map((t, index) => (
                <Card 
                    key={t.id} 
                    onClick={() => selectionMode ? toggleSelection(t.id) : null}
                    className={`flex items-center gap-4 !p-4 group relative overflow-hidden transition-all duration-300 hover:translate-x-1 ${selectionMode ? 'cursor-pointer' : ''} ${selectionMode && selectedIds.has(t.id) ? 'ring-2 ring-finova-main bg-teal-50/50 dark:bg-teal-900/30' : ''}`}
                >
                    {/* Checkbox for Selection Mode */}
                    {selectionMode && (
                        <div className="flex-shrink-0 animate-pop">
                            {selectedIds.has(t.id) ? (
                                <div className="w-[22px] h-[22px] rounded-full bg-finova-main flex items-center justify-center shadow-sm border border-finova-main">
                                    <Check size={14} strokeWidth={3} className="text-white" />
                                </div>
                            ) : (
                                <div className="w-[22px] h-[22px] rounded-full border-2 border-gray-300 dark:border-gray-600 bg-white/50 dark:bg-black/20"></div>
                            )}
                        </div>
                    )}

                    {/* Icon */}
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-gray-100/80 dark:bg-gray-800/80 text-gray-500 dark:text-gray-300 flex-shrink-0 backdrop-blur-sm transition-transform group-hover:scale-110">
                         {/* Simple logic for icon based on category could go here, defaulting to TrendingDown */}
                        <TrendingDown size={20} />
                    </div>
                    
                    {/* Text & Tags */}
                    <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-finova-text dark:text-white truncate pr-2 text-base transition-colors group-hover:text-finova-main dark:group-hover:text-finova-secondary">{t.title}</h4>
                        <div className="flex items-center gap-2 flex-wrap mt-0.5">
                            <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400 bg-gray-100/50 dark:bg-gray-700/50 px-2 py-0.5 rounded-md whitespace-nowrap">{t.category}</span>
                            {t.frequency !== 'One-time' && (
                                <span className="text-[10px] text-finova-main dark:text-finova-secondary font-bold bg-teal-50/50 dark:bg-teal-900/30 px-1.5 py-0.5 rounded-md flex items-center gap-1 whitespace-nowrap">
                                    <Repeat size={10} /> {t.frequency}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Right Side: Amount & Actions */}
                    <div className="flex items-center gap-2 flex-shrink-0 ml-auto">
                        <span className="font-bold text-finova-text dark:text-white mr-2 whitespace-nowrap text-lg">
                            {t.amount < 0 ? '+' : '-'}{currency}{Math.abs(t.amount).toFixed(0)}<span className="text-sm opacity-60">.{Math.abs(t.amount).toFixed(2).split('.')[1]}</span>
                        </span>
                        
                        {!selectionMode && (
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity translate-x-4 group-hover:translate-x-0 duration-300">
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenEdit(t);
                                    }}
                                    className="text-gray-400 hover:text-finova-main dark:text-gray-500 dark:hover:text-finova-secondary p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 active:scale-90 transition-transform"
                                >
                                    <Edit2 size={16} />
                                </button>
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (window.confirm("Are you sure you want to delete this expense?")) {
                                            onDeleteExpense(t.id);
                                        }
                                    }}
                                    className="text-gray-400 hover:text-red-500 dark:text-gray-500 dark:hover:text-red-400 p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 active:scale-90 transition-transform"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        )}
                    </div>
                </Card>
            ))}
            </div>
        )}
      </div>

      <AddExpenseModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleModalSave}
        selectedDate={currentDate}
        expenseToEdit={expenseToEdit}
        currencySymbol={currency}
      />

      <RecurringManager 
        isOpen={isRecurringMgrOpen}
        onClose={() => setIsRecurringMgrOpen(false)}
        rules={recurringRules}
        onToggleActive={onToggleRecurring || (() => {})}
        onSkipNext={onSkipRecurring || (() => {})}
        onDeleteRule={onDeleteRecurringRule || (() => {})}
        currencySymbol={currency}
      />

      {/* Budget Edit Modal */}
      {isBudgetModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4">
              <div className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[2rem] p-6 shadow-2xl animate-pop border border-white/20 dark:border-white/10">
                  <h2 className="text-xl font-bold text-finova-text dark:text-white mb-4">Set Monthly Budget</h2>
                  <form onSubmit={handleBudgetSave}>
                       <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 ml-1">Limit Amount</label>
                       <div className="relative mb-6">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-finova-main font-bold text-lg">{currency}</span>
                            <input 
                                type="number"
                                value={newBudgetAmount}
                                onChange={(e) => setNewBudgetAmount(e.target.value)}
                                className="w-full bg-gray-50 dark:bg-black/20 rounded-2xl py-3 pl-10 pr-4 text-xl font-bold text-finova-text dark:text-white focus:outline-none focus:ring-2 focus:ring-finova-main/50"
                                autoFocus
                                placeholder="0.00"
                            />
                       </div>
                       <div className="flex gap-3">
                           <button type="button" onClick={() => setIsBudgetModalOpen(false)} className="flex-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 py-3 rounded-xl font-bold">Cancel</button>
                           <button type="submit" className="flex-1 bg-finova-main text-white py-3 rounded-xl font-bold shadow-lg shadow-teal-500/30">Save</button>
                       </div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};
