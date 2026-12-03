import React from 'react';
import { Button } from './Button';
import { useComingSoon } from './ComingSoon';

interface SocialButtonProps {
  provider: 'google' | 'apple';
  className?: string;
}

export const SocialButton: React.FC<SocialButtonProps> = ({ provider, className = '' }) => {
  const comingSoon = useComingSoon();
  const isGoogle = provider === 'google';
  
  return (
    <Button 
      variant="outline" 
      onClick={() => comingSoon(`${isGoogle ? 'Google' : 'Apple'} sign-in`)}
      className={`flex-1 flex gap-2 items-center justify-center border-gray-600 bg-[#0f172a] hover:bg-[#1e293b] hover:border-gray-500 text-sm py-2 px-4 h-[44px] ${className}`}
    >
      {isGoogle ? (
        <svg viewBox="0 0 24 24" className="w-5 h-5">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
          <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.04 2.26-.74 3.58-.79 2.12-.04 3.5.99 4.32 2.76-3.8 2.33-2.92 7.09.81 8.36-.88 2.07-2.01 4.15-3.79 5.84zm-3.05-18.1c-.81.04-2.18.59-2.92 1.34-.84.86-1.41 2.22-1.22 3.39 1.16.14 2.34-.37 3.24-1.2 1.05-1.02 1.4-2.34 1.14-3.53-.08 0-.16 0-.24 0z" />
        </svg>
      )}
      <span>{isGoogle ? 'Google' : 'Apple ID'}</span>
    </Button>
  );
};
