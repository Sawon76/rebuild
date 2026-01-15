
import React from 'react';
import { Calendar, Clock } from 'lucide-react';

interface SmartDatetimeInputProps {
  value?: Date;
  onValueChange: (date: Date) => void;
  type?: 'date' | 'time' | 'datetime';
  label?: string;
  placeholder?: string;
  className?: string;
}

export const SmartDatetimeInput: React.FC<SmartDatetimeInputProps> = ({
  value,
  onValueChange,
  type = 'datetime',
  label,
  className = ''
}) => {
  
  const formatDateForInput = (date: Date | undefined, inputType: string) => {
    if (!date || isNaN(date.getTime())) return '';
    
    const pad = (n: number) => String(n).padStart(2, '0');
    
    const y = date.getFullYear();
    const m = pad(date.getMonth() + 1);
    const d = pad(date.getDate());
    const h = pad(date.getHours());
    const min = pad(date.getMinutes());

    if (inputType === 'date') return `${y}-${m}-${d}`;
    if (inputType === 'time') return `${h}:${min}`;
    return `${y}-${m}-${d}T${h}:${min}`;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!val) return;

    // Construct new date preserving existing parts where possible
    const current = value && !isNaN(value.getTime()) ? new Date(value) : new Date();
    
    if (type === 'date') {
       // val is YYYY-MM-DD
       const [y, m, d] = val.split('-').map(Number);
       current.setFullYear(y);
       current.setMonth(m - 1);
       current.setDate(d);
    } else if (type === 'time') {
       // val is HH:MM
       const [h, m] = val.split(':').map(Number);
       current.setHours(h);
       current.setMinutes(m);
       current.setSeconds(0);
       current.setMilliseconds(0);
    } else {
       // val is YYYY-MM-DDTHH:MM
       const d = new Date(val);
       if (!isNaN(d.getTime())) {
           onValueChange(d);
           return;
       }
    }
    
    onValueChange(current);
  };

  const inputType = type === 'datetime' ? 'datetime-local' : type;
  const Icon = type === 'time' ? Clock : Calendar;

  return (
    <div className={`relative group ${className}`}>
      {label && <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 ml-1">{label}</label>}
      <div className="relative">
        <Icon size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-finova-main transition-colors pointer-events-none z-10" />
        <input
          type={inputType}
          value={formatDateForInput(value, inputType)}
          onChange={handleChange}
          className="w-full bg-white/50 dark:bg-black/20 dark:text-white rounded-2xl py-3.5 pl-11 pr-4 text-sm font-medium text-finova-text focus:outline-none focus:ring-2 focus:ring-finova-main/50 border border-transparent focus:border-finova-main/30 transition-all shadow-sm appearance-none"
          style={{ colorScheme: 'light dark' }}
        />
      </div>
    </div>
  );
};
