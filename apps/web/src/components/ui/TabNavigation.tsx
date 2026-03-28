import React from "react";
import { Button } from "./button";

interface TabNavigationProps {
  tabs: { key: string; label: string }[];
  activeTab: string;
  onTabChange: (key: string) => void;
}

export const TabNavigation: React.FC<TabNavigationProps> = ({ tabs, activeTab, onTabChange }) => {
  return (
    <div className="flex items-center gap-1 bg-[#E8ECEF] rounded-xl px-1">
      {tabs.map((tab) => (
        <Button
          key={tab.key}
          size="sm"
          className={
            `rounded-xl border-none shadow-none ` +
            (activeTab === tab.key ? "bg-white text-black shadow-md rounded-[10px] px-4" : "bg-transparent text-[#5E5B5B] font-normal")
          }
          onClick={() => onTabChange(tab.key)}
        >
          {tab.label}
        </Button>
      ))}
    </div>
  );
};
