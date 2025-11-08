import React from 'react';

interface ActionButtonProps {
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  // Fix: Changed JSX.Element to React.ReactElement to resolve namespace error.
  icon?: React.ReactElement;
  ariaLabel: string;
}

const ActionButton: React.FC<ActionButtonProps> = ({ onClick, disabled = false, children, icon, ariaLabel }) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className="flex items-center justify-center gap-3 w-full max-w-sm px-6 py-4 my-2 bg-blue-600 text-white text-xl font-bold rounded-lg shadow-lg hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-400 focus:ring-opacity-75 transition-transform transform hover:scale-105 disabled:bg-gray-500 disabled:cursor-not-allowed disabled:scale-100"
    >
      {icon && React.cloneElement(icon, { className: "h-7 w-7" })}
      <span>{children}</span>
    </button>
  );
};

export default ActionButton;
