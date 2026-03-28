"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import React, { useState } from "react";

interface MenuSuperiorProps {
  menu: "resumo";
  onMenuChange: (menu: "resumo") => void;
  onSearch?: (searchTerm: string) => void;
  searchTerm?: string;
}

export default function MenuSuperior({ 
  menu, 
  onMenuChange, 
  onSearch,
  searchTerm = ""
}: MenuSuperiorProps) {
  const [localSearchTerm, setLocalSearchTerm] = useState(searchTerm);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setLocalSearchTerm(value);
    if (onSearch) {
      onSearch(value);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(localSearchTerm);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 bg-white rounded-2xl p-2 h-auto mx-auto w-full">
      <div className="flex items-center bg-[#FD0544] p-2 h-[48px] sm:h-[56px] rounded-[8px] w-full sm:w-auto">
        <Button
          className="relative z-10 h-full py-2 px-3 sm:px-4 bg-transparent hover:bg-transparent flex-1 sm:flex-none text-white"
          onClick={() => onMenuChange('resumo')}
        >
          <span className="font-semibold text-sm sm:text-base leading-6">Resumo</span>
        </Button>
      </div>
      <div className="hidden sm:block w-px h-10 bg-[#E8ECEF]"></div>
      <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 sm:gap-4 py-2 px-3 sm:px-4 bg-[#E8ECEF] rounded-[10px] w-full sm:w-auto">
        <Input
          type="text"
          placeholder="Pesquisar..."
          value={localSearchTerm}
          onChange={handleSearchChange}
          className="border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-black font-normal text-sm sm:text-base p-0 h-auto"
        />
        <button type="submit" className="flex items-center">
          <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#485B6B]" />
        </button>
      </form>
    </div>
  );
} 