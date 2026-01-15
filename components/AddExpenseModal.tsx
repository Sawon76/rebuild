
import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { X, Tag, Repeat, ChevronDown, ChevronUp, Calendar, Clock } from 'lucide-react';
import { Expense, ExpenseFrequency, RecurringTransaction } from '../types';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any, isRecurringRule: boolean) => void;
  selectedDate: Date;
  expenseToEdit?: Expense;
  currencySymbol: string;
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({ 
  isOpen, 
  onClose, 
  onSave, 
  selectedDate, 
  expenseToEdit,
  currencySymbol
}) => {
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Food');
  const [frequency, setFrequency] = useState<ExpenseFrequency>(ExpenseFrequency.ONE_TIME);
  
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(''); // Optional for recurring
  const [time, setTime] = useState('09:00'); // Default for recurring

  // Custom Dropdown State
  const [openDropdown, setOpenDropdown] = useState<'category' | 'frequency' | null>(null);

  // Refs for triggering pickers
  const dateInputRef = useRef<HTMLInputElement>(null);
  const startDateInputRef = useRef<HTMLInputElement>(null);
  const endDateInputRef = useRef<HTMLInputElement>(null);
  const timeInputRef = useRef<HTMLInputElement>(null);

  // Reset or Populate form when modal opens
  useEffect(() => {
    if (isOpen) {
      if (expenseToEdit) {
        setAmount(expenseToEdit.amount.toString());
        setTitle(expenseToEdit.title);
        setCategory(expenseToEdit.category);
        setFrequency(expenseToEdit.frequency);
        setDate(expenseToEdit.date);
        setEndDate('');
        setTime('09:00');
      } else {
        setAmount('');
        setTitle('');
        setCategory('Food');
        setFrequency(ExpenseFrequency.ONE_TIME);
        setEndDate('');
        setTime('09:00');
        
        // Default date based on selectedDate but defaulting to today if current view is month
        const localDate = new Date(selectedDate);
        const today = new Date();
        // If selectedDate is just month view (usually 1st of month), check if today is in that month
        if (localDate.getMonth() === today.getMonth() && localDate.getFullYear() === today.getFullYear()) {
             setDate(today.toISOString().split('T')[0]);
        } else {
             // If navigating past/future months, default to 1st
             // Adjust for timezone offset when converting to string
             const offset = localDate.getTimezoneOffset();
             const d = new Date(localDate.getTime() - (offset*60*1000));
             setDate(d.toISOString().split('T')[0]);
        }
      }
      setOpenDropdown(null);
    }
  }, [isOpen, expenseToEdit, selectedDate]);

  // Click outside to close dropdowns
  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
          if (openDropdown && !(event.target as Element).closest('.custom-select-container')) {
              setOpenDropdown(null);
          }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openDropdown]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !title) return;

    const isRecurring = frequency !== ExpenseFrequency.ONE_TIME;

    if (isRecurring) {
        const recurringRule: Partial<RecurringTransaction> = {
            title,
            amount: parseFloat(amount),
            category,
            frequency,
            startDate: date,
            endDate: endDate || undefined,
            time,
            isActive: true,
            skippedDates: []
        };
        onSave(recurringRule, true);
    } else {
        const expense: Partial<Expense> = {
            id: expenseToEdit?.id,
            title,
            amount: parseFloat(amount),
            category,
            frequency,
            date
        };
        onSave(expense, false);
    }
    
    onClose();
  };

  const adjustAmount = (delta: number) => {
    const current = parseFloat(amount) || 0;
    const newAmount = Math.max(0, current + delta);
    setAmount(newAmount.toFixed(2));
  };

  const showPicker = (ref: React.RefObject<HTMLInputElement>) => {
    if (ref.current) {
        // Detect if running in iframe (common in preview environments like stackblitz)
        // showPicker is usually blocked in cross-origin iframes
        let isInIframe = false;
        try { isInIframe = window.self !== window.top; } catch (e) { isInIframe = true; }

        try {
            if (!isInIframe && 'showPicker' in ref.current && typeof (ref.current as any).showPicker === 'function') {
                (ref.current as any).showPicker();
            } else {
                ref.current.focus();
                ref.current.click();
            }
        } catch (e) {
            // Fallback for security errors
            ref.current.focus();
            try { ref.current.click(); } catch (err) {}
        }
    }
  };

  const categories = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Bills', 'Health', 'Education', 'Housing', 'Other'];
  const frequencies = [
      { label: 'One-time', value: ExpenseFrequency.ONE_TIME },
      { label: 'Daily', value: ExpenseFrequency.DAILY },
      { label: 'Monthly', value: ExpenseFrequency.MONTHLY },
      { label: 'Yearly', value: ExpenseFrequency.YEARLY },
  ];

  const modalContent = (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4 sm:p-0">
      <div className="bg-white/90 dark:bg-gray-900/90 w-full max-w-md rounded-[2rem] p-8 shadow-2xl transform transition-all max-h-[90vh] overflow-y-auto no-scrollbar backdrop-blur-2xl border border-white/20 dark:border-white/10 animate-pop">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-bold text-finova-text dark:text-white">
            {expenseToEdit ? 'Edit Expense' : 'Add Expense'}
          </h2>
          <button onClick={onClose} className="p-2 bg-gray-100/50 dark:bg-gray-800/50 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors active:scale-90">
            <X size={20} className="text-gray-600 dark:text-gray-300" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 ml-1">Amount</label>
            <div className="relative group">
              <span className="absolute left-5 top-1/2 -translate-y-1/2 text-finova-main font-bold text-xl group-focus-within:scale-110 transition-transform">{currencySymbol}</span>
              <input 
                type="number" 
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-white/50 dark:bg-black/20 dark:text-white rounded-2xl py-4 pl-12 pr-12 text-2xl font-bold text-finova-text focus:outline-none focus:ring-2 focus:ring-finova-main/50 placeholder-gray-300 dark:placeholder-gray-700 transition-all border border-transparent focus:border-finova-main/30 focus:scale-[1.02] origin-left"
                placeholder="0.00"
                step="0.01"
                autoFocus
              />
               <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                        type="button" 
                        onClick={() => adjustAmount(1)}
                        className="text-gray-400 hover:text-finova-main transition-colors p-0.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded active:scale-90"
                    >
                        <ChevronUp size={16} />
                    </button>
                    <button 
                        type="button" 
                        onClick={() => adjustAmount(-1)}
                        className="text-gray-400 hover:text-finova-main transition-colors p-0.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded active:scale-90"
                    >
                        <ChevronDown size={16} />
                    </button>
                </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 ml-1">Description</label>
            <input 
              type="text" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-white/50 dark:bg-black/20 dark:text-white rounded-2xl p-4 text-lg font-medium text-finova-text focus:outline-none focus:ring-2 focus:ring-finova-main/50 transition-all border border-transparent focus:border-finova-main/30 focus:scale-[1.02] origin-left"
              placeholder="What is this for?"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="relative custom-select-container">
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 ml-1">Category</label>
                <div className="relative group">
                    <Tag size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 z-10 pointer-events-none group-focus-within:text-finova-main transition-colors" />
                    <button 
                        type="button"
                        onClick={() => setOpenDropdown(openDropdown === 'category' ? null : 'category')}
                        className="w-full bg-white/50 dark:bg-black/20 dark:text-white rounded-2xl py-3.5 pl-10 pr-4 text-sm font-medium text-finova-text focus:outline-none focus:ring-2 focus:ring-finova-main/50 border border-transparent focus:border-finova-main/30 flex justify-between items-center text-left active:scale-[0.98] transition-transform"
                    >
                        <span className="truncate">{category}</span>
                        <ChevronDown size={16} className={`text-gray-400 flex-shrink-0 transition-transform duration-300 ${openDropdown === 'category' ? 'rotate-180' : ''}`} />
                    </button>
                    
                    {openDropdown === 'category' && (
                        <div className="absolute top-full left-0 right-0 mt-2 bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden z-50 max-h-48 overflow-y-auto no-scrollbar animate-fade-in-down">
                            {categories.map(c => (
                                <div 
                                    key={c}
                                    onClick={() => { setCategory(c); setOpenDropdown(null); }}
                                    className={`px-4 py-3 text-sm font-medium cursor-pointer transition-colors ${category === c ? 'bg-finova-main/10 text-finova-main dark:bg-finova-main/20 dark:text-finova-secondary' : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                                >
                                    {c}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
             </div>
             <div className="relative custom-select-container">
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 ml-1">Frequency</label>
                <div className="relative group">
                    <Repeat size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 z-10 pointer-events-none group-focus-within:text-finova-main transition-colors" />
                    <button 
                        type="button"
                        onClick={() => setOpenDropdown(openDropdown === 'frequency' ? null : 'frequency')}
                        className="w-full bg-white/50 dark:bg-black/20 dark:text-white rounded-2xl py-3.5 pl-10 pr-4 text-sm font-medium text-finova-text focus:outline-none focus:ring-2 focus:ring-finova-main/50 border border-transparent focus:border-finova-main/30 flex justify-between items-center text-left active:scale-[0.98] transition-transform"
                    >
                        <span className="truncate">{frequencies.find(f => f.value === frequency)?.label}</span>
                        <ChevronDown size={16} className={`text-gray-400 flex-shrink-0 transition-transform duration-300 ${openDropdown === 'frequency' ? 'rotate-180' : ''}`} />
                    </button>

                    {openDropdown === 'frequency' && (
                        <div className="absolute top-full left-0 right-0 mt-2 bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden z-50 animate-fade-in-down">
                            {frequencies.map(f => (
                                <div 
                                    key={f.value}
                                    onClick={() => { setFrequency(f.value); setOpenDropdown(null); }}
                                    className={`px-4 py-3 text-sm font-medium cursor-pointer transition-colors ${frequency === f.value ? 'bg-finova-main/10 text-finova-main dark:bg-finova-main/20 dark:text-finova-secondary' : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                                >
                                    {f.label}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
             </div>
          </div>

          {/* Regular Date Field (Non-Recurring) */}
          {frequency === ExpenseFrequency.ONE_TIME && (
            <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 ml-1">Date</label>
                <div className="relative group">
                    <Calendar 
                        size={16} 
                        onClick={() => showPicker(dateInputRef)}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-finova-main cursor-pointer z-10 transition-colors" 
                    />
                    <input 
                        ref={dateInputRef}
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full bg-white/50 dark:bg-black/20 dark:text-white rounded-2xl py-3.5 pl-11 pr-4 text-sm font-medium text-finova-text focus:outline-none focus:ring-2 focus:ring-finova-main/50 border border-transparent focus:border-finova-main/30 transition-all shadow-sm cursor-pointer"
                        style={{ colorScheme: 'light dark' }}
                    />
                </div>
            </div>
          )}

          {/* Conditional Recurring Fields */}
          {frequency !== ExpenseFrequency.ONE_TIME && (
            <div className="bg-teal-50/50 dark:bg-teal-900/20 p-5 rounded-2xl space-y-4 animate-fade-in border border-teal-100/50 dark:border-teal-800/30 origin-top">
                <div className="flex items-center gap-2 text-finova-main text-xs font-bold uppercase tracking-wider">
                    <Repeat size={12} /> Recurring Settings
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1 ml-1">Start Date</label>
                        <div className="relative group">
                             <Calendar 
                                size={15} 
                                onClick={() => showPicker(startDateInputRef)}
                                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-finova-main cursor-pointer z-10 transition-colors" 
                             />
                             <input 
                                ref={startDateInputRef}
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full bg-white/80 dark:bg-black/30 rounded-xl py-3 pl-8 pr-1 text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-finova-main/50 text-finova-text dark:text-white [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
                                style={{ colorScheme: 'light dark' }}
                             />
                        </div>
                    </div>
                     <div>
                        <label className="block text-xs font-medium text-gray-500 mb-1 ml-1">End Date (Opt)</label>
                         <div className="relative group">
                             <Calendar 
                                size={15} 
                                onClick={() => showPicker(endDateInputRef)}
                                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-finova-main cursor-pointer z-10 transition-colors" 
                             />
                             <input 
                                ref={endDateInputRef}
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full bg-white/80 dark:bg-black/30 rounded-xl py-3 pl-8 pr-1 text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-finova-main/50 text-finova-text dark:text-white [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
                                style={{ colorScheme: 'light dark' }}
                             />
                        </div>
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1 ml-1">Process Time</label>
                    <div className="relative group">
                         <Clock 
                            size={15} 
                            onClick={() => showPicker(timeInputRef)}
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-finova-main cursor-pointer z-10 transition-colors" 
                         />
                         <input 
                            ref={timeInputRef}
                            type="time"
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                            className="w-full bg-white/80 dark:bg-black/30 rounded-xl py-3 pl-8 pr-1 text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-finova-main/50 text-finova-text dark:text-white [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
                            style={{ colorScheme: 'light dark' }}
                         />
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1 ml-1">
                        Expense will be added automatically at this time on due dates.
                    </p>
                </div>
            </div>
          )}

          <button 
            type="submit" 
            className="w-full bg-finova-main hover:bg-finova-main/90 text-white font-bold py-4 rounded-2xl shadow-lg shadow-teal-300/50 dark:shadow-none active:scale-[0.98] hover:scale-[1.01] transition-all mt-4"
          >
            {expenseToEdit ? 'Save Changes' : (frequency !== ExpenseFrequency.ONE_TIME ? 'Set Recurring Rule' : 'Add Expense')}
          </button>
        </form>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
};
