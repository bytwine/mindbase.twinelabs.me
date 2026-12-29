import React from 'react';

interface GeminiLogoProps {
  className?: string;
  size?: number;
}

/**
 * Google Gemini 4-pointed curved star logo ("gwiazdka z czteroma ramionami")
 * Minimalist, high precision SVG geometry.
 */
export const GeminiLogo: React.FC<GeminiLogoProps> = ({ className = 'w-6 h-6', size }) => {
  return (
    <svg
      id="gemini-star-logo"
      viewBox="0 0 100 100"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={size ? { width: size, height: size } : undefined}
      aria-label="Google Gemini 4-pointed Star Logo"
    >
      {/* 
        Four-pointed star formed by smooth curved arcs:
        Starts at Top (50, 4) -> curves inward to (50, 50) -> Right (96, 50) 
        -> curves inward to (50, 50) -> Bottom (50, 96) 
        -> curves inward to (50, 50) -> Left (4, 50) 
        -> curves inward to (50, 50) -> Top (50, 4)
      */}
      <path
        d="M 50 4 
           Q 50 50 96 50 
           Q 50 50 50 96 
           Q 50 50 4 50 
           Q 50 50 50 4 Z"
        fill="currentColor"
      />
    </svg>
  );
};
