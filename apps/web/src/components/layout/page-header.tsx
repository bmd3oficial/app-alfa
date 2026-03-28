'use client';

import { Bell } from 'lucide-react';
import React from 'react';
import { useHeader } from '@/context/HeaderContext';

export default function PageHeader() {
  const { title, subtitle } = useHeader();

  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h2 className="text-2xl font-bold text-white">{title}</h2>
        <p className="text-gray-300 text-sm mt-1">{subtitle}</p>
      </div>
      <div className="flex items-center gap-2">
        <Bell className="w-5 h-5 text-gray-400" />
        <span className="text-sm text-gray-400 bg-gray-700 px-3 py-1 rounded-full">
          0 notificações
        </span>
      </div>
    </div>
  );
}
