
import React, { useState } from 'react';
import { DebtItem } from '../types';
import { X, Plus, Handshake, ArrowUpRight, ArrowDownLeft, CheckCircle, Trash2, Calendar, User, ChevronUp, ChevronDown } from 'lucide-react';

interface DebtManagerProps {
  isOpen: boolean;
  onClose: () => void;
  debts: DebtItem[];
  onSaveDebt: (debt: DebtItem) => void;
  onDeleteDebt: (id: string) => void;
  onSettleDebt: (debt: DebtItem) => void;
  currencySymbol: string;
}

export const DebtManager: React.FC<DebtManagerProps> = ({
  isOpen,
  onClose,
  debts,
  onSaveDebt,
  onDeleteDebt,
  onSettleDebt,
  currencySymbol
}) => {
  const [activeTab, setActiveTab] = useState<'LEND' | 'BORROW'>('LEND');
  const [view, setView] = useState<'LIST' | 'ADD'>('LIST');
  
  // Form State
  const [person, setPerson] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');

  if (!isOpen) return null;

  const filteredDebts = debts.filter(d => d.type === activeTab && !d.isSettled);
  const settledDebts = debts.filter(d => d.type === activeTab && d.isSettled);

  const handleCreate = (e: React.FormEvent) => {
      e.preventDefault();
      const newDebt: DebtItem = {
          id: `${Date.now()}-debt`,
          type: activeTab,
          person,
          amount: parseFloat(amount),
          date,
          note,
          isSettled: false
      };
      onSaveDebt(newDebt);
      resetForm();
      setView('LIST');
  };

  const resetForm = () => {
      setPerson('');
      setAmount('');
      setNote('');
      setDate(new Date().toISOString().split('T')[0]);
  };

  const adjustAmount = (delta: number) => {
    const current = parseFloat(amount) || 0;
    const next = Math.max(0, current + delta);
    setAmount(next.toString());
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4">
      <div className="bg-white/90 dark:bg-gray-900/90 w-full max-w-md h-[85vh] rounded-[2.5rem] shadow-2xl overflow-hidden backdrop-blur-2xl border border-white/20 dark:border-white/10 flex flex-col">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-200/50 dark:border-gray-800/50 flex justify-between items-center bg-white/40 dark:bg-gray-800/40">
            <div>
                <h2 className="text-xl font-bold text-finova-text dark:text-white flex items-center gap-2">
                    <Handshake className="text-finova-main" size={24} />
                    Debt Manager
                </h2>
            </div>
            <button onClick={onClose} className="p-2 bg-gray-100/50 dark:bg-gray-800/50 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                <X size={20} className="text-gray-600 dark:text-gray-300" />
            </button>
        </div>

        {/* Tab Switcher */}
        <div className="p-4 flex gap-2">
            <button 
                onClick={() => { setActiveTab('LEND'); setView('LIST'); }}
                className={`flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${activeTab === 'LEND' ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400 ring-2 ring-green-500/20' : 'bg-gray-100 dark:bg-gray-800 text-gray-400'}`}
            >
                <ArrowUpRight size={18} /> I Lent (Assets)
            </button>
            <button 
                onClick={() => { setActiveTab('BORROW'); setView('LIST'); }}
                className={`flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${activeTab === 'BORROW' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400 ring-2 ring-red-500/20' : 'bg-gray-100 dark:bg-gray-800 text-gray-400'}`}
            >
                <ArrowDownLeft size={18} /> I Borrowed
            </button>
        </div>

        {view === 'LIST' ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-6 no-scrollbar">
                
                {/* Active List */}
                <div className="space-y-3">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Active</h3>
                    {filteredDebts.length === 0 ? (
                        <div className="text-center py-8 opacity-50">
                            <p className="text-sm text-gray-500">Nothing here.</p>
                        </div>
                    ) : (
                        filteredDebts.map(d => (
                            <div key={d.id} className="bg-white/60 dark:bg-gray-800/60 border border-gray-100/50 dark:border-gray-700/50 p-4 rounded-2xl flex justify-between items-center shadow-sm">
                                <div>
                                    <p className="font-bold text-finova-text dark:text-white flex items-center gap-2">
                                        <User size={14} className="text-gray-400" /> {d.person}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">{d.note || (d.type === 'LEND' ? 'Lent money' : 'Borrowed money')}</p>
                                    <p className="text-[10px] text-gray-400 mt-1">{d.date}</p>
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                    <span className={`text-lg font-bold ${d.type === 'LEND' ? 'text-green-600' : 'text-red-500'}`}>
                                        {currencySymbol}{d.amount}
                                    </span>
                                    <div className="flex gap-2">
                                        <button 
                                            onClick={() => onDeleteDebt(d.id)}
                                            className="p-1.5 text-gray-400 hover:text-red-500 bg-gray-100 dark:bg-gray-700 rounded-lg transition-colors"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                        <button 
                                            onClick={() => onSettleDebt(d)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold text-white shadow-md active:scale-95 transition-transform ${d.type === 'LEND' ? 'bg-green-600' : 'bg-finova-main'}`}
                                        >
                                            {d.type === 'LEND' ? 'Receive' : 'Pay Back'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* History List */}
                {settledDebts.length > 0 && (
                    <div className="space-y-3 pt-4 border-t border-gray-200/50 dark:border-gray-800/50">
                        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Settled History</h3>
                        {settledDebts.map(d => (
                            <div key={d.id} className="bg-gray-50/50 dark:bg-gray-900/30 p-4 rounded-2xl flex justify-between items-center opacity-70">
                                <div>
                                    <p className="font-medium text-finova-text dark:text-gray-300 decoration-slice line-through">{d.person}</p>
                                    <p className="text-xs text-gray-400">Settled</p>
                                </div>
                                <span className="font-medium text-gray-500 dark:text-gray-400 line-through">
                                    {currencySymbol}{d.amount}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        ) : (
            // Add Form
            <div className="p-6 flex-1 overflow-y-auto">
                <h3 className="text-lg font-bold text-finova-text dark:text-white mb-6">
                    {activeTab === 'LEND' ? 'Lend Money' : 'Borrow Money'}
                </h3>
                <form onSubmit={handleCreate} className="space-y-4">
                    <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">Person Name</label>
                        <input 
                            value={person}
                            onChange={e => setPerson(e.target.value)}
                            placeholder={activeTab === 'LEND' ? "Who are you lending to?" : "Who are you borrowing from?"}
                            className="w-full bg-white/50 dark:bg-black/20 p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-finova-main/50 text-finova-text dark:text-white"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">Amount</label>
                        <div className="relative group">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400">{currencySymbol}</span>
                            <input 
                                type="number"
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                                placeholder="0.00"
                                className="w-full bg-white/50 dark:bg-black/20 p-4 pl-8 pr-8 rounded-2xl focus:outline-none focus:ring-2 focus:ring-finova-main/50 text-finova-text dark:text-white"
                                required
                            />
                             <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button 
                                        type="button" 
                                        onClick={() => adjustAmount(10)}
                                        className="text-gray-400 hover:text-finova-main transition-colors p-0.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded active:scale-90"
                                    >
                                        <ChevronUp size={12} />
                                    </button>
                                    <button 
                                        type="button" 
                                        onClick={() => adjustAmount(-10)}
                                        className="text-gray-400 hover:text-finova-main transition-colors p-0.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded active:scale-90"
                                    >
                                        <ChevronDown size={12} />
                                    </button>
                               </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
                            <div className="relative">
                                <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input 
                                    type="date"
                                    value={date}
                                    onChange={e => setDate(e.target.value)}
                                    className="w-full bg-white/50 dark:bg-black/20 py-4 pl-10 pr-2 rounded-2xl focus:outline-none focus:ring-2 focus:ring-finova-main/50 text-finova-text dark:text-white text-sm"
                                />
                            </div>
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1">Note (Optional)</label>
                        <input 
                            value={note}
                            onChange={e => setNote(e.target.value)}
                            placeholder="Reason..."
                            className="w-full bg-white/50 dark:bg-black/20 p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-finova-main/50 text-finova-text dark:text-white"
                        />
                    </div>

                    <div className="pt-4 flex gap-3">
                        <button type="button" onClick={() => setView('LIST')} className="flex-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 py-4 rounded-2xl font-bold">Cancel</button>
                        <button type="submit" className="flex-1 bg-finova-main text-white py-4 rounded-2xl font-bold shadow-lg shadow-teal-500/30">Save</button>
                    </div>
                </form>
            </div>
        )}

        {view === 'LIST' && (
            <div className="p-4 border-t border-gray-200/50 dark:border-gray-800/50">
                <button onClick={() => setView('ADD')} className="w-full bg-finova-main text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-teal-500/30 dark:shadow-none hover:scale-[1.02] transition-transform">
                    <Plus size={20} /> Add New {activeTab === 'LEND' ? 'Asset' : 'Liability'}
                </button>
            </div>
        )}
      </div>
    </div>
  );
};
