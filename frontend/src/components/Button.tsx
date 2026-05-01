import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'default',
  size = 'default',
  className = '',
  ...props
}) => {
  let baseClasses = 'inline-flex items-center justify-center rounded-md font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none';
  
  let variantClasses = '';
  if (variant === 'default') {
    variantClasses = 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500';
  } else if (variant === 'outline') {
    variantClasses = 'border border-slate-600 text-slate-200 hover:bg-slate-700';
  } else if (variant === 'ghost') {
    variantClasses = 'text-slate-200 hover:bg-slate-700';
  }

  let sizeClasses = '';
  if (size === 'sm') {
    sizeClasses = 'h-8 px-3 text-sm';
  } else if (size === 'lg') {
    sizeClasses = 'h-12 px-6 text-lg';
  } else {
    sizeClasses = 'h-10 px-4 py-2';
  }

  return (
    <button
      className={`${baseClasses} ${variantClasses} ${sizeClasses} ${className}`}
      {...props}
    />
  );
};
