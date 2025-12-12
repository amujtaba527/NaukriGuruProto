import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

const Card: React.FC<CardProps> = ({ children, className }) => {
  return (
    <div className={`bg-white/70 shadow-lg shadow-primary-900/5 rounded-2xl p-6 border border-primary/10 backdrop-blur-sm overflow-hidden ${className}`}>
      {children}
    </div>
  );
};

export default Card;