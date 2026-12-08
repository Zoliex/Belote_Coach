import React from 'react';
import { Suit } from '../engine/belote';

interface SuitIconProps {
  suit: Suit;
  className?: string;
  size?: number;
}

export const SuitIcon: React.FC<SuitIconProps> = ({ suit, className = '', size = 18 }) => {
  const isRed = suit === 'hearts' || suit === 'diamonds';
  const defaultColor = isRed ? '#B4232A' : '#1A1F24';

  switch (suit) {
    case 'hearts':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          style={{ color: className ? undefined : defaultColor }}
          className={className}
          aria-hidden="true"
        >
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      );
    case 'diamonds':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          style={{ color: className ? undefined : defaultColor }}
          className={className}
          aria-hidden="true"
        >
          <path d="M12 2L4.5 12 12 22l7.5-10L12 2z" />
        </svg>
      );
    case 'spades':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          style={{ color: className ? undefined : defaultColor }}
          className={className}
          aria-hidden="true"
        >
          <path d="M12 2C9 6.5 4 10.2 4 14.5c0 2.6 2 4.5 4.4 4.5 1.3 0 2.4-.6 3.1-1.5-.2 1.7-.9 3.2-2 4.5h5c-1.1-1.3-1.8-2.8-2-4.5.7.9 1.8 1.5 3.1 1.5 2.4 0 4.4-1.9 4.4-4.5C20 10.2 15 6.5 12 2z" />
        </svg>
      );
    case 'clubs':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          style={{ color: className ? undefined : defaultColor }}
          className={className}
          aria-hidden="true"
        >
          <path d="M12 2.5a4.2 4.2 0 0 0-4.2 4.2c0 1.4.7 2.6 1.7 3.4a4.3 4.3 0 0 0-5.8 4c0 2.4 1.9 4.3 4.3 4.3 1.4 0 2.7-.7 3.5-1.8-.2 1.8-.9 3.4-2 4.9h5c-1.1-1.5-1.8-3.1-2-4.9.8 1.1 2.1 1.8 3.5 1.8 2.4 0 4.3-1.9 4.3-4.3a4.3 4.3 0 0 0-5.8-4c1-.8 1.7-2 1.7-3.4A4.2 4.2 0 0 0 12 2.5z" />
        </svg>
      );
  }
};
