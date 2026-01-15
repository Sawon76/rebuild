
import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({ children, className = '', onClick }) => {
  return (
    <div 
      onClick={onClick}
      className={`
        relative
        bg-white/70 dark:bg-gray-900/60 
        backdrop-blur-xl 
        border border-white/40 dark:border-white/5
        rounded-[2rem] 
        shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.2)]
        p-6
        transition-all duration-300 ease-out
        ${className} 
        ${onClick ? 'cursor-pointer active:scale-[0.98] hover:bg-white/80 dark:hover:bg-gray-900/80 hover:shadow-xl hover:-translate-y-1' : ''}
      `}
    >
      {children}
    </div>
  );
};
