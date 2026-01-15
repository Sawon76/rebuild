
import React, { useState } from 'react';
import { SideBudget, Expense, ExpenseFrequency } from '../types';
import { X, Plus, PiggyBank, ArrowRight, Trash2, CheckCircle, ShoppingBag, Archive, AlertCircle, ChevronUp, ChevronDown } from 'lucide-react';
import { AddExpenseModal } from './AddExpenseModal';

interface SideBudgetManagerProps {
  isOpen: boolean;
  onClose: () => void;
  budgets: SideBudget[];
  onSaveBudget: (budget: SideBudget) => void;
  onDeleteBudget: (id: string) => void;
  currencySymbol: string;
}

export const SideBudgetManager: React.FC<SideBudgetManagerProps> = ({
  isOpen,
  onClose,
  budgets,
  onSaveBudget,
  onDeleteBudget,
  currencySymbol
}) => {
  const [view, setView] = useState<'LIST' | 'CREATE' | 'DETAIL' | 'CONFIRM_CLOSE'>('LIST');
  const [selectedBudget, setSelectedBudget] = useState<SideBudget | null>(null);
  
  // Create Form State
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  
  // Expense Modal for Side Budget
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);

  if (!isOpen) return null;

  const activeBudgets = budgets.filter(b => b.isActive);
  const closedBudgets = budgets.filter(b => !b.isActive).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const calculateSpent = (expenses: Expense[]) => expenses.reduce((sum, e) => sum + e.amount, 0);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const newBudget: SideBudget = {
        id: `${Date.now()}-sb`,
        name: newName,
        totalAllocation: parseFloat(newAmount),
        expenses: [],
        isActive: true,
        createdAt: new Date().toISOString()
    };
    onSaveBudget(newBudget);
    setNewName('');
    setNewAmount('');
    setView('LIST');
  };

  const handleAddExpense = (data: any) => {
    if (!selectedBudget) return;
    
    // Convert generic data to expense
    const newExpense: Expense = {
        id: `${Date.now()}-sb-exp`,
        title: data.title,
        amount: data.amount,
        category: data.category,
        date: data.date || new Date().toISOString().split('T')[0],
        frequency: ExpenseFrequency.ONE_TIME
    };

    const updatedBudget = {
        ...selectedBudget,
        expenses: [...selectedBudget.expenses, newExpense]
    };
    
    onSaveBudget(updatedBudget);
    setSelectedBudget(updatedBudget);
    setIsExpenseModalOpen(false);
  };

  const handleCloseBudgetClick = () => {
      if(!selectedBudget) return;
      setView('CONFIRM_CLOSE');
  };

  const finalizeCloseBudget = () => {
      if(!selectedBudget) return;
      const updatedBudget = { ...selectedBudget, isActive: false };
      onSaveBudget(updatedBudget);
      setSelectedBudget(null);
      setView('LIST');
  };
  
  const handleDeleteBudget = (id: string) => {
      if(!window.confirm("Delete this record permanently?")) return;
      onDeleteBudget(id);
      if(selectedBudget?.id === id) {
          setSelectedBudget(null);
          setView('LIST');
      }
  };

  const adjustNewAmount = (delta: number) => {
    const current = parseFloat(newAmount) || 0;
    const next = Math.max(0, current + delta);
    setNewAmount(next.toString());
  };

  const renderCreate = () => (
      <div className="p-6">
          <h2 className="text-xl font-bold text-finova-text dark:text-white mb-6">New Side Budget</h2>
          <form onSubmit={handleCreate} className="space-y-4">
              <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Budget Name</label>
                  <input 
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    placeholder="e.g. Shopping for Dad"
                    className="w-full bg-white/50 dark:bg-black/20 p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-finova-main/50 text-finova-text dark:text-white"
                    required
                  />
              </div>
              <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Total Allocation</label>
                  <div className="relative group">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400">{currencySymbol}</span>
                      <input 
                        type="number"
                        value={newAmount}
                        onChange={e => setNewAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-white/50 dark:bg-black/20 p-4 pl-8 pr-8 rounded-2xl focus:outline-none focus:ring-2 focus:ring-finova-main/50 text-finova-text dark:text-white"
                        required
                      />
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button 
                                type="button" 
                                onClick={() => adjustNewAmount(10)}
                                className="text-gray-400 hover:text-finova-main transition-colors p-0.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded active:scale-90"
                            >
                                <ChevronUp size={12} />
                            </button>
                            <button 
                                type="button" 
                                onClick={() => adjustNewAmount(-10)}
                                className="text-gray-400 hover:text-finova-main transition-colors p-0.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded active:scale-90"
                            >
                                <ChevronDown size={12} />
                            </button>
                       </div>
                  </div>
              </div>
              <button className="w-full bg-finova-main text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-300/50 dark:shadow-none mt-4">Create Budget</button>
              <button type="button" onClick={() => setView('LIST')} className="w-full text-gray-500 py-3 text-sm font-medium">Cancel</button>
          </form>
      </div>
  );

  const renderConfirmClose = () => {
      if (!selectedBudget) return null;
      const spent = calculateSpent(selectedBudget.expenses);
      const remaining = selectedBudget.totalAllocation - spent;
      
      return (
          <div className="p-6 flex flex-col h-full justify-center">
              <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600 dark:text-green-400">
                      <CheckCircle size={32} />
                  </div>
                  <h2 className="text-xl font-bold text-finova-text dark:text-white mb-2">Finish Budget?</h2>
                  <p className="text-sm text-gray-500">You are about to close <span className="font-semibold text-gray-700 dark:text-gray-300">"{selectedBudget.name}"</span>.</p>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-6 space-y-3 mb-8 border border-gray-100 dark:border-gray-700">
                  <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Total Budget</span>
                      <span className="font-semibold text-finova-text dark:text-white">{currencySymbol}{selectedBudget.totalAllocation}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Total Spent</span>
                      <span className="font-semibold text-red-500">-{currencySymbol}{spent}</span>
                  </div>
                  <div className="w-full h-px bg-gray-200 dark:bg-gray-700 my-2"></div>
                  <div className="flex justify-between items-center">
                      <span className="text-gray-900 dark:text-white font-medium">Money to Return</span>
                      <span className="text-xl font-bold text-green-600">{currencySymbol}{remaining.toFixed(2)}</span>
                  </div>
              </div>

              <button 
                  onClick={finalizeCloseBudget}
                  className="w-full bg-green-600 hover:bg-green-700 text-white py-4 rounded-2xl font-bold mb-3 transition-colors shadow-lg shadow-green-200/50 dark:shadow-none"
              >
                  Confirm & Move to History
              </button>
              <button 
                  onClick={() => setView('DETAIL')}
                  className="w-full text-gray-500 py-2 text-sm font-medium hover:text-gray-700 dark:hover:text-gray-300"
              >
                  Cancel
              </button>
          </div>
      );
  };

  const renderDetail = () => {
      if (!selectedBudget) return null;
      const spent = calculateSpent(selectedBudget.expenses);
      const remaining = selectedBudget.totalAllocation - spent;
      const percent = Math.min((spent / selectedBudget.totalAllocation) * 100, 100);

      return (
          <div className="flex flex-col h-full">
              <div className="p-6 border-b border-gray-200/50 dark:border-gray-800/50">
                  <div className="flex items-center gap-2 text-gray-500 text-sm mb-2 cursor-pointer hover:text-finova-main" onClick={() => setView('LIST')}>
                      <ArrowRight className="rotate-180" size={16} /> Back
                  </div>
                  <div className="flex justify-between items-start">
                    <h2 className="text-2xl font-bold text-finova-text dark:text-white">{selectedBudget.name}</h2>
                    {selectedBudget.isActive ? (
                        <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-medium">Active</span>
                    ) : (
                        <span className="bg-gray-100 text-gray-500 text-xs px-2 py-1 rounded-full font-medium flex items-center gap-1"><Archive size={12}/> History</span>
                    )}
                  </div>
                  
                  <div className="mt-6 bg-finova-main/10 dark:bg-finova-main/20 p-4 rounded-2xl border border-finova-main/10">
                      <div className="flex justify-between text-sm mb-2">
                          <span className="text-gray-500 dark:text-gray-400">Total Budget</span>
                          <span className="font-bold dark:text-white">{currencySymbol}{selectedBudget.totalAllocation}</span>
                      </div>
                      <div className="h-3 bg-white/50 dark:bg-gray-700 rounded-full overflow-hidden mb-2">
                          <div className="h-full bg-finova-main transition-all duration-500" style={{ width: `${percent}%` }}></div>
                      </div>
                      <div className="flex justify-between text-sm">
                          <span className="text-finova-main font-medium">Spent: {currencySymbol}{spent}</span>
                          <span className={`${remaining < 0 ? 'text-red-500' : 'text-gray-500 dark:text-gray-400'}`}>Remaining: {currencySymbol}{remaining}</span>
                      </div>
                  </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
                  <h3 className="text-sm font-semibold text-gray-500 ml-1">Expenses</h3>
                  {selectedBudget.expenses.length === 0 ? (
                      <p className="text-center text-gray-400 text-sm py-4">No expenses recorded yet.</p>
                  ) : (
                      selectedBudget.expenses.map(exp => (
                          <div key={exp.id} className="bg-white/50 dark:bg-gray-800/50 p-3 rounded-2xl flex justify-between items-center border border-gray-100/50 dark:border-gray-700/50">
                              <div>
                                  <p className="font-medium text-finova-text dark:text-white text-sm">{exp.title}</p>
                                  <p className="text-xs text-gray-400">{exp.category}</p>
                              </div>
                              <span className="font-bold text-finova-text dark:text-white">-{currencySymbol}{exp.amount}</span>
                          </div>
                      ))
                  )}
              </div>

              {selectedBudget.isActive && (
                  <div className="p-4 border-t border-gray-200/50 dark:border-gray-800/50 space-y-3">
                      <button 
                        type="button"
                        onClick={() => setIsExpenseModalOpen(true)}
                        className="w-full bg-finova-text dark:bg-white dark:text-black text-white py-4 rounded-2xl font-bold flex justify-center gap-2 items-center shadow-lg"
                      >
                          <Plus size={18} /> Add Expense
                      </button>
                      <button 
                        type="button"
                        onClick={handleCloseBudgetClick}
                        className="w-full bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-green-100 dark:hover:bg-green-900/40 transition-colors"
                      >
                          <CheckCircle size={18} /> Finish & Return Remaining
                      </button>
                  </div>
              )}
          </div>
      );
  };

  const renderList = () => (
      <div className="flex flex-col h-full">
          <div className="p-6 border-b border-gray-200/50 dark:border-gray-800/50 flex justify-between items-center">
            <div>
                <h2 className="text-xl font-bold text-finova-text dark:text-white">Side Budgets</h2>
                <p className="text-xs text-gray-500">Track isolated spending (e.g. Trips, Events)</p>
            </div>
            <button onClick={onClose} className="p-2 bg-gray-100/50 dark:bg-gray-800/50 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                <X size={20} className="text-gray-600 dark:text-gray-300" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
              {activeBudgets.length === 0 && (
                  <div className="bg-blue-50/50 dark:bg-blue-900/20 p-4 rounded-2xl flex gap-3 items-start border border-blue-100 dark:border-blue-800/30">
                      <ShoppingBag className="text-blue-500 mt-1 flex-shrink-0" size={20} />
                      <div>
                          <p className="text-sm font-bold text-blue-700 dark:text-blue-300">Father's Money?</p>
                          <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                              Use this feature when someone gives you money for a specific purpose (Shopping, Trip) and you need to return the change. It won't affect your main budget.
                          </p>
                      </div>
                  </div>
              )}

              {activeBudgets.map(b => {
                  const spent = calculateSpent(b.expenses);
                  const percent = Math.min((spent / b.totalAllocation) * 100, 100);
                  return (
                      <div key={b.id} onClick={() => { setSelectedBudget(b); setView('DETAIL'); }} className="bg-white/60 dark:bg-gray-800/60 border border-gray-100/50 dark:border-gray-700/50 p-4 rounded-2xl cursor-pointer hover:shadow-lg transition-all backdrop-blur-sm">
                          <div className="flex justify-between items-start mb-3">
                              <h3 className="font-bold text-finova-text dark:text-white">{b.name}</h3>
                              <span className="text-xs font-bold text-finova-main bg-indigo-50 dark:bg-indigo-900/30 px-2 py-1 rounded-md">{currencySymbol}{b.totalAllocation}</span>
                          </div>
                          <div className="space-y-1">
                              <div className="flex justify-between text-xs text-gray-500">
                                  <span>Spent: {currencySymbol}{spent}</span>
                                  <span>{percent.toFixed(0)}%</span>
                              </div>
                              <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                                  <div className="h-full bg-finova-accent" style={{ width: `${percent}%` }}></div>
                              </div>
                          </div>
                      </div>
                  );
              })}

              {closedBudgets.length > 0 && (
                  <>
                      <div className="flex items-center gap-2 mt-6 mb-2">
                        <Archive size={14} className="text-gray-400" />
                        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">History (Finished Budgetary)</h3>
                      </div>
                      
                      {closedBudgets.map(b => {
                           const spent = calculateSpent(b.expenses);
                           const remaining = b.totalAllocation - spent;
                           return (
                              <div key={b.id} onClick={() => { setSelectedBudget(b); setView('DETAIL'); }} className="cursor-pointer opacity-70 hover:opacity-100 transition-opacity bg-gray-50/50 dark:bg-gray-900/50 border border-transparent hover:border-gray-200 dark:hover:border-gray-700 p-4 rounded-2xl flex justify-between items-center">
                                  <div>
                                      <p className="font-medium text-finova-text dark:text-white text-sm">{b.name}</p>
                                      <div className="flex gap-3 text-xs text-gray-500">
                                        <span>Total: {currencySymbol}{b.totalAllocation}</span>
                                        <span>Spent: {currencySymbol}{spent}</span>
                                      </div>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <div className="flex flex-col items-end">
                                        <span className="text-[10px] font-bold text-green-600 bg-green-50 dark:bg-green-900/20 px-2 py-0.5 rounded-full mb-0.5">Returned</span>
                                        <span className="text-xs font-bold text-green-600 dark:text-green-400">{currencySymbol}{remaining.toFixed(2)}</span>
                                    </div>
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); handleDeleteBudget(b.id); }} 
                                        className="p-2 text-gray-400 hover:text-red-500"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                  </div>
                              </div>
                           );
                      })}
                  </>
              )}
          </div>

          <div className="p-4 border-t border-gray-200/50 dark:border-gray-800/50">
              <button onClick={() => setView('CREATE')} className="w-full bg-finova-main text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-200/50 dark:shadow-none">
                  <Plus size={20} /> New Side Budget
              </button>
          </div>
      </div>
  );

  return (
    <>
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4">
      <div className="bg-white/90 dark:bg-gray-900/90 w-full max-w-md h-[85vh] rounded-[2.5rem] shadow-2xl overflow-hidden backdrop-blur-2xl border border-white/20 dark:border-white/10">
          {view === 'LIST' && renderList()}
          {view === 'CREATE' && renderCreate()}
          {view === 'DETAIL' && renderDetail()}
          {view === 'CONFIRM_CLOSE' && renderConfirmClose()}
      </div>
    </div>
    
    <AddExpenseModal 
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        onSave={(data) => handleAddExpense(data)}
        selectedDate={new Date()}
        currencySymbol={currencySymbol}
        expenseToEdit={undefined}
    />
    </>
  );
};
