import { clsx } from 'clsx';
import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

export function Card({ children, className, onClick }: CardProps) {
  return (
    <div 
      onClick={onClick}
      className={clsx(
        "bg-cyber-surface/40 backdrop-blur-md border border-cyber-secondary rounded-lg p-3 transition-all duration-300",
        "hover:border-cyber-primary hover:shadow-[0_0_15px_rgba(45,212,191,0.15)]",
        "cursor-pointer",
        className
      )}
    >
      {children}
    </div>
  );
}