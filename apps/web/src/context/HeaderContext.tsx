'use client';

import React, { createContext, useState, useContext, ReactNode } from 'react';

interface HeaderContextType {
  title: string;
  subtitle: string;
  setHeader: (title: string, subtitle: string) => void;
}

const HeaderContext = createContext<HeaderContextType | undefined>(undefined);

export const HeaderProvider = ({ children }: { children: ReactNode }) => {
  const [headerInfo, setHeaderInfo] = useState({ title: '', subtitle: '' });

  const setHeader = (title: string, subtitle: string) => {
    setHeaderInfo({ title, subtitle });
  };

  return (
    <HeaderContext.Provider value={{ ...headerInfo, setHeader }}>
      {children}
    </HeaderContext.Provider>
  );
};

export const useHeader = () => {
  const context = useContext(HeaderContext);
  if (context === undefined) {
    throw new Error('useHeader must be used within a HeaderProvider');
  }
  return context;
};
