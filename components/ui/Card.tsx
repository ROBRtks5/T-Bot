
import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
}

const Card: React.FC<CardProps> = ({ children, className = '', title }) => {
  return (
    <div className={`bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl shadow-lg p-4 sm:p-6 ${className}`}>
      {title && <h2 className="text-xl font-bold text-gray-200 mb-4">{title}</h2>}
      {children}
    </div>
  );
};

export default Card;
   