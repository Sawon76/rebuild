
import React, { useState, useRef } from 'react';
import { SideBudget, DebtItem, Expense, ExpenseFrequency } from '../types';
import { Plus, PiggyBank, Handshake, ArrowRight, Trash2, CheckCircle, ShoppingBag, Archive, ChevronUp, ChevronDown, ArrowUpRight, ArrowDownLeft, User, Calendar } from 'lucide-react';
import { AddExpenseModal } from './AddExpenseModal';
import { Card } from './ui/Card';

interface PlanningProps {
  sideBudgets: SideBudget[];
  debts: DebtItem[];
  currencySymbol: string;
  
  // Side Budget Handlers
  onSaveSideBudget: (budget: SideBudget) => void;
  onDeleteSideBudget: (id: string) => void;
  
  // Debt Handlers
  onSaveDebt: (debt: DebtItem) => void;
  onDeleteDebt: (id: string) => void;
  onSettleDebt: (debt: DebtItem) => void;
}

export const Planning: React.FC<PlanningProps> = ({
  sideBudgets,
  debts,
  currencySymbol,
  onSaveSideBudget,
  onDeleteSideBudget,
  onSaveDebt,
  onDeleteDebt,
  onSettleDebt
}) => {
  const [activeSection, setActiveSection] = useState<'BUDGETS' | 'DEBTS'>('BUDGETS');
  
  // --- Side Budget State ---
  const [budgetView, setBudgetView] = useState<'LIST' | 'CREATE' | 'DETAIL' | 'CONFIRM_CLOSE'>('LIST');
  const [selectedBudget, setSelectedBudget] = useState<SideBudget | null>(null);
  const [newBudgetName, setNewBudgetName] = useState('');
  const [newBudgetAmount, setNewBudgetAmount] = useState('');
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);

  // --- Debt State ---
  const [debtTab, setDebtTab] = useState<'LEND' | 'BORROW'>('LEND');
  const [debtView, setDebtView] = useState<'LIST' | 'ADD'>('LIST');
  const [debtPerson, setDebtPerson] = useState('');
  const [debtAmount, setDebtAmount] = useState('');
  const [debtDate, setDebtDate] = useState(new Date().toISOString().split('T')[0]);
  const [debtNote, setDebtNote] = useState('');

  const debtDateRef = useRef<HTMLInputElement>(null);

  // === Side Budget Logic ===
  
  const activeBudgets = sideBudgets.filter(b => b.isActive);
  const closedBudgets = sideBudgets.filter(b => !b.isActive).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const calculateSpent = (expenses: Expense[]) => expenses.reduce((sum, e) => sum + e.amount, 0);

  const handleCreateBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const newBudget: SideBudget = {
        id: `${Date.now()}-sb`,
        name: newBudgetName,
        totalAllocation: parseFloat(newBudgetAmount),
        expenses: [],
        isActive: true,
        createdAt: new Date().toISOString()
    };
    onSaveSideBudget(newBudget);
    setNewBudgetName('');
    setNewBudgetAmount('');
    setBudgetView('LIST');
  };

  const handleAddBudgetExpense = (data: any) => {
    if (!selectedBudget) return;
    const newExpense: Expense = {
        id: `${Date.now()}-sb-exp`,
        title: data.title,
        amount: data.amount,
        category: data.category,
        date: data.date || new Date().toISOString().split('T')[0],
        frequency: ExpenseFrequency.ONE_TIME
    };
    const updatedBudget = { ...selectedBudget, expenses: [...selectedBudget.expenses, newExpense] };
    onSaveSideBudget(updatedBudget);
    setSelectedBudget(updatedBudget);
    setIsExpenseModalOpen(false);
  };

  const finalizeCloseBudget = () => {
      if(!selectedBudget) return;
      const updatedBudget = { ...selectedBudget, isActive: false };
      onSaveSideBudget(updatedBudget);
      setSelectedBudget(null);
      setBudgetView('LIST');
  };

  const handleDeleteBudget = (id: string) => {
      if(!window.confirm("Delete this record permanently?")) return;
      onDeleteSideBudget(id);
      if(selectedBudget?.id === id) {
          setSelectedBudget(null);
          setBudgetView('LIST');
      }
  };

  const adjustBudgetAmount = (delta: number) => {
      const current = parseFloat(newBudgetAmount) || 0;
      setNewBudgetAmount(Math.max(0, current + delta).toString());
  };

  // === Debt Logic ===

  const filteredDebts = debts.filter(d => d.type === debtTab && !d.isSettled);
  const settledDebts = debts.filter(d => d.type === debtTab && d.isSettled);

  const handleCreateDebt = (e: React.FormEvent) => {
      e.preventDefault();
      const newDebt: DebtItem = {
          id: `${Date.now()}-debt`,
          type: debtTab,
          person: debtPerson,
          amount: parseFloat(debtAmount),
          date: debtDate,
          note: debtNote,
          isSettled: false
      };
      onSaveDebt(newDebt);
      setDebtPerson('');
      setDebtAmount('');
      setDebtNote('');
      setDebtDate(new Date().toISOString().split('T')[0]);
      setDebtView('LIST');
  };

  const adjustDebtAmount = (delta: number) => {
      const current = parseFloat(debtAmount) || 0;
      setDebtAmount(Math.max(0, current + delta).toString());
  };
  
  const showPicker = () => {
    if (debtDateRef.current) {
        // Detect iframe to prevent security error
        let isInIframe = false;
        try { isInIframe = window.self !== window.top; } catch (e) { isInIframe = true; }

        try {
            if (!isInIframe && 'showPicker' in debtDateRef.current && typeof (debtDateRef.current as any).showPicker === 'function') {
                (debtDateRef.current as any).showPicker();
            } else {
                debtDateRef.current.focus();
                debtDateRef.current.click();
            }
        } catch (e) {
            debtDateRef.current.focus();
             try { debtDateRef.current.click(); } catch (err) {}
        }
    }
  };


  // === Renders ===

  const renderSideBudgets = () => {
    if (budgetView === 'CREATE') {
        return (
            <div className="animate-fade-in">
                <div className="flex items-center gap-2 mb-4">
                    <button onClick={() => setBudgetView('LIST')} className="p-2 bg-gray-100 dark:bg-gray-800 rounded-full active:scale-90 transition-transform">
                        <ArrowRight className="rotate-180 text-gray-600 dark:text-gray-300" size={20} />
                    </button>
                    <h2 className="text-lg font-bold text-finova-text dark:text-white">New Side Budget</h2>
                </div>
                <Card>
                    <form onSubmit={handleCreateBudget} className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Budget Name</label>
                            <input 
                                value={newBudgetName} onChange={e => setNewBudgetName(e.target.value)} placeholder="e.g. Trip Fund"
                                className="w-full bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl text-finova-text dark:text-white focus:outline-none focus:ring-2 focus:ring-finova-main/50" required
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Total Allocation</label>
                            <div className="relative group">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400">{currencySymbol}</span>
                                <input 
                                    type="number" value={newBudgetAmount} onChange={e => setNewBudgetAmount(e.target.value)} placeholder="0.00"
                                    className="w-full bg-gray-50 dark:bg-gray-900/50 p-4 pl-8 rounded-xl text-finova-text dark:text-white focus:outline-none focus:ring-2 focus:ring-finova-main/50" required
                                />
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button type="button" onClick={() => adjustBudgetAmount(10)} className="text-gray-400 hover:text-finova-main p-0.5"><ChevronUp size={12} /></button>
                                    <button type="button" onClick={() => adjustBudgetAmount(-10)} className="text-gray-400 hover:text-finova-main p-0.5"><ChevronDown size={12} /></button>
                                </div>
                            </div>
                        </div>
                        <button className="w-full bg-finova-main text-white py-4 rounded-xl font-bold shadow-lg">Create Budget</button>
                    </form>
                </Card>
            </div>
        );
    }

    if (budgetView === 'DETAIL' && selectedBudget) {
        const spent = calculateSpent(selectedBudget.expenses);
        const remaining = selectedBudget.totalAllocation - spent;
        const percent = Math.min((spent / selectedBudget.totalAllocation) * 100, 100);

        return (
            <div className="animate-fade-in h-full flex flex-col relative pb-32">
                <div className="flex items-center justify-between mb-4">
                     <button onClick={() => setBudgetView('LIST')} className="flex items-center gap-2 text-gray-500 hover:text-finova-text transition-colors">
                        <ArrowRight className="rotate-180" size={20} /> Back
                     </button>
                     {selectedBudget.isActive ? 
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-bold">Active</span> :
                        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full font-bold">History</span>
                     }
                </div>

                <div className="bg-finova-main/5 dark:bg-finova-main/10 p-5 rounded-2xl border border-finova-main/10 mb-4">
                      <h2 className="text-2xl font-bold text-finova-text dark:text-white mb-2">{selectedBudget.name}</h2>
                      <div className="flex justify-between text-sm mb-2">
                          <span className="text-gray-500 dark:text-gray-400">Budget: {currencySymbol}{selectedBudget.totalAllocation}</span>
                          <span className="font-bold text-finova-main">Spent: {currencySymbol}{spent}</span>
                      </div>
                      <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mb-2">
                          <div className="h-full bg-finova-main transition-all duration-500" style={{ width: `${percent}%` }}></div>
                      </div>
                      <p className={`text-right text-sm font-medium ${remaining < 0 ? 'text-red-500' : 'text-gray-500'}`}>Remaining: {currencySymbol}{remaining.toFixed(2)}</p>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 mb-4">
                    {selectedBudget.expenses.length === 0 ? <p className="text-center text-gray-400 text-sm py-4">No expenses yet.</p> : 
                        selectedBudget.expenses.map(exp => (
                            <div key={exp.id} className="bg-white dark:bg-gray-800 p-3 rounded-xl flex justify-between items-center shadow-sm">
                                <div><p className="font-medium text-finova-text dark:text-white text-sm">{exp.title}</p><p className="text-xs text-gray-400">{exp.category}</p></div>
                                <span className="font-bold text-finova-text dark:text-white">-{currencySymbol}{exp.amount}</span>
                            </div>
                        ))
                    }
                </div>
                
                {selectedBudget.isActive && (
                    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-full max-w-md px-4 z-50">
                        <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-md p-3 rounded-2xl border border-white/20 dark:border-white/10 shadow-xl space-y-2">
                            <button onClick={() => setIsExpenseModalOpen(true)} className="w-full bg-finova-text text-white py-3 rounded-xl font-bold flex justify-center gap-2 items-center shadow-md active:scale-95 transition-transform"><Plus size={18} /> Add Expense</button>
                            <button onClick={() => setBudgetView('CONFIRM_CLOSE')} className="w-full bg-green-50 text-green-600 dark:bg-green-900/20 py-3 rounded-xl font-bold flex justify-center gap-2 items-center active:scale-95 transition-transform"><CheckCircle size={18} /> Finish</button>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    if (budgetView === 'CONFIRM_CLOSE' && selectedBudget) {
         const spent = calculateSpent(selectedBudget.expenses);
         const remaining = selectedBudget.totalAllocation - spent;
         return (
             <div className="animate-fade-in text-center pt-8">
                 <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600"><CheckCircle size={32} /></div>
                 <h2 className="text-xl font-bold text-finova-text dark:text-white mb-2">Close Budget?</h2>
                 <p className="text-gray-500 mb-6">Moving "{selectedBudget.name}" to history.</p>
                 <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl mb-6">
                     <div className="flex justify-between mb-2 text-sm"><span className="text-gray-500">Return to wallet</span><span className="font-bold text-green-600 text-lg">{currencySymbol}{remaining.toFixed(2)}</span></div>
                 </div>
                 <button onClick={finalizeCloseBudget} className="w-full bg-green-600 text-white py-3 rounded-xl font-bold mb-3 shadow-lg">Confirm</button>
                 <button onClick={() => setBudgetView('DETAIL')} className="w-full text-gray-500 font-medium">Cancel</button>
             </div>
         );
    }

    return (
        <div className="animate-fade-in space-y-4">
            <button onClick={() => setBudgetView('CREATE')} className="w-full bg-finova-main text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-md hover:scale-[1.01] transition-transform">
                <Plus size={18} /> New Budget
            </button>
            
            {activeBudgets.length === 0 && (
                 <div className="bg-blue-50/50 dark:bg-blue-900/10 p-4 rounded-xl flex gap-3 items-start border border-blue-100 dark:border-blue-800/30">
                    <ShoppingBag className="text-blue-500 mt-1 flex-shrink-0" size={20} />
                    <p className="text-xs text-blue-600 dark:text-blue-400">Use this for specific funds (e.g. Trips, Events) to keep them separate from your main monthly budget.</p>
                </div>
            )}

            <div className="space-y-3">
                {activeBudgets.map(b => {
                    const spent = calculateSpent(b.expenses);
                    const percent = Math.min((spent / b.totalAllocation) * 100, 100);
                    return (
                        <div key={b.id} onClick={() => { setSelectedBudget(b); setBudgetView('DETAIL'); }} className="bg-white dark:bg-gray-800 p-4 rounded-xl cursor-pointer hover:shadow-md transition-all border border-gray-100 dark:border-gray-700">
                             <div className="flex justify-between mb-2">
                                <h3 className="font-bold text-finova-text dark:text-white">{b.name}</h3>
                                <span className="text-xs bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 px-2 py-1 rounded font-bold">{currencySymbol}{b.totalAllocation}</span>
                             </div>
                             <div className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden mb-1">
                                 <div className="h-full bg-finova-accent" style={{ width: `${percent}%` }}></div>
                             </div>
                             <div className="flex justify-between text-xs text-gray-400">
                                 <span>Spent: {currencySymbol}{spent}</span>
                                 <span>{percent.toFixed(0)}%</span>
                             </div>
                        </div>
                    );
                })}
            </div>

            {closedBudgets.length > 0 && (
                <div className="pt-4">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1"><Archive size={12}/> History</h3>
                    <div className="space-y-2 opacity-70">
                        {closedBudgets.map(b => (
                            <div key={b.id} onClick={() => { setSelectedBudget(b); setBudgetView('DETAIL'); }} className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded-xl flex justify-between items-center cursor-pointer">
                                <div><p className="font-medium text-sm text-finova-text dark:text-white">{b.name}</p><p className="text-xs text-gray-400">Closed</p></div>
                                <div className="flex items-center gap-3">
                                    <span className="text-xs font-bold text-green-600">Ret: {currencySymbol}{(b.totalAllocation - calculateSpent(b.expenses)).toFixed(0)}</span>
                                    <button onClick={(e) => { e.stopPropagation(); handleDeleteBudget(b.id); }} className="text-gray-400 hover:text-red-500"><Trash2 size={14} /></button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
  };

  const renderDebts = () => {
    if (debtView === 'ADD') {
        return (
            <div className="animate-fade-in">
                 <div className="flex items-center gap-2 mb-4">
                    <button onClick={() => setDebtView('LIST')} className="p-2 bg-gray-100 dark:bg-gray-800 rounded-full active:scale-90 transition-transform">
                        <ArrowRight className="rotate-180 text-gray-600 dark:text-gray-300" size={20} />
                    </button>
                    <h2 className="text-lg font-bold text-finova-text dark:text-white">{debtTab === 'LEND' ? 'Lend Asset' : 'Borrow Liability'}</h2>
                </div>
                <Card>
                    <form onSubmit={handleCreateDebt} className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Person</label>
                            <input value={debtPerson} onChange={e => setDebtPerson(e.target.value)} placeholder="Name" className="w-full bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl text-finova-text dark:text-white focus:outline-none focus:ring-2 focus:ring-finova-main/50" required />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Amount</label>
                            <div className="relative group">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400">{currencySymbol}</span>
                                <input type="number" value={debtAmount} onChange={e => setDebtAmount(e.target.value)} placeholder="0.00" className="w-full bg-gray-50 dark:bg-gray-900/50 p-4 pl-8 rounded-xl text-finova-text dark:text-white focus:outline-none focus:ring-2 focus:ring-finova-main/50" required />
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button type="button" onClick={() => adjustDebtAmount(10)} className="text-gray-400 hover:text-finova-main p-0.5"><ChevronUp size={12} /></button>
                                    <button type="button" onClick={() => adjustDebtAmount(-10)} className="text-gray-400 hover:text-finova-main p-0.5"><ChevronDown size={12} /></button>
                                </div>
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
                            <div className="relative">
                                <Calendar 
                                    size={16} 
                                    onClick={showPicker}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-finova-main cursor-pointer z-10 transition-colors" 
                                />
                                <input 
                                    ref={debtDateRef}
                                    type="date" 
                                    value={debtDate} 
                                    onChange={e => setDebtDate(e.target.value)} 
                                    className="w-full bg-gray-50 dark:bg-gray-900/50 py-4 pl-10 pr-2 rounded-xl text-finova-text dark:text-white focus:outline-none focus:ring-2 focus:ring-finova-main/50 cursor-pointer" 
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Note</label>
                            <input value={debtNote} onChange={e => setDebtNote(e.target.value)} placeholder="Optional note..." className="w-full bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl text-finova-text dark:text-white focus:outline-none focus:ring-2 focus:ring-finova-main/50" />
                        </div>
                        <button className="w-full bg-finova-main text-white py-4 rounded-xl font-bold shadow-lg">Save Record</button>
                    </form>
                </Card>
            </div>
        );
    }

    return (
        <div className="animate-fade-in space-y-4">
            <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
                 <button onClick={() => setDebtTab('LEND')} className={`flex-1 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all ${debtTab === 'LEND' ? 'bg-white dark:bg-gray-700 shadow text-green-600' : 'text-gray-400'}`}>
                    <ArrowUpRight size={16} /> I Lent
                 </button>
                 <button onClick={() => setDebtTab('BORROW')} className={`flex-1 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all ${debtTab === 'BORROW' ? 'bg-white dark:bg-gray-700 shadow text-red-500' : 'text-gray-400'}`}>
                    <ArrowDownLeft size={16} /> I Borrowed
                 </button>
            </div>

            <button onClick={() => setDebtView('ADD')} className="w-full bg-finova-main text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-md hover:scale-[1.01] transition-transform">
                <Plus size={18} /> New Record
            </button>

            <div className="space-y-3">
                {filteredDebts.length === 0 ? <p className="text-center text-gray-400 text-sm py-6">No records.</p> : 
                    filteredDebts.map(d => (
                        <div key={d.id} className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4 rounded-xl flex justify-between items-center shadow-sm">
                            <div>
                                <p className="font-bold text-finova-text dark:text-white flex items-center gap-2"><User size={14} className="text-gray-400" /> {d.person}</p>
                                <p className="text-xs text-gray-500 mt-1">{d.note || d.date}</p>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                                <span className={`text-lg font-bold ${d.type === 'LEND' ? 'text-green-600' : 'text-red-500'}`}>{currencySymbol}{d.amount}</span>
                                <div className="flex gap-2">
                                    <button onClick={() => onDeleteDebt(d.id)} className="p-1.5 text-gray-400 hover:text-red-500 bg-gray-50 dark:bg-gray-700 rounded-lg"><Trash2 size={14} /></button>
                                    <button onClick={() => onSettleDebt(d)} className={`px-3 py-1.5 rounded-lg text-xs font-bold text-white shadow active:scale-95 ${d.type === 'LEND' ? 'bg-green-600' : 'bg-finova-main'}`}>{d.type === 'LEND' ? 'Receive' : 'Pay'}</button>
                                </div>
                            </div>
                        </div>
                    ))
                }
            </div>
            
            {settledDebts.length > 0 && (
                <div className="pt-4 border-t border-gray-200/50 dark:border-gray-700/50">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Settled</h3>
                    <div className="space-y-2 opacity-60">
                         {settledDebts.map(d => (
                             <div key={d.id} className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded-xl flex justify-between items-center">
                                 <span className="font-medium text-sm text-finova-text dark:text-gray-400 line-through">{d.person}</span>
                                 <span className="font-medium text-sm text-gray-400 line-through">{currencySymbol}{d.amount}</span>
                             </div>
                         ))}
                    </div>
                </div>
            )}
        </div>
    );
  };

  return (
    <div className="space-y-6 pb-24 animate-fade-in px-2">
       <div className="flex items-center justify-between mb-2">
           <div>
            <h1 className="text-2xl font-bold text-finova-text dark:text-white">Planning</h1>
            <p className="text-finova-textLight dark:text-gray-400 text-sm mt-1">Manage extra funds and debts</p>
           </div>
       </div>

       <div className="bg-gray-200 dark:bg-gray-800/80 p-1.5 rounded-2xl flex relative">
            <button onClick={() => setActiveSection('BUDGETS')} className={`flex-1 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all relative z-10 ${activeSection === 'BUDGETS' ? 'text-finova-text dark:text-white bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}>
                <PiggyBank size={18} /> Side Budgets
            </button>
            <button onClick={() => setActiveSection('DEBTS')} className={`flex-1 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all relative z-10 ${activeSection === 'DEBTS' ? 'text-finova-text dark:text-white bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}>
                <Handshake size={18} /> Debts
            </button>
       </div>

       {activeSection === 'BUDGETS' ? renderSideBudgets() : renderDebts()}
       
       <AddExpenseModal 
          isOpen={isExpenseModalOpen}
          onClose={() => setIsExpenseModalOpen(false)}
          onSave={(data) => handleAddBudgetExpense(data)}
          selectedDate={new Date()}
          currencySymbol={currencySymbol}
          expenseToEdit={undefined}
       />
    </div>
  );
};
