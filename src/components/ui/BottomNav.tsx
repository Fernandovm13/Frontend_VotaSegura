"use client";

import React from "react";
import { Users, User } from "lucide-react";

interface BottomNavProps {
  activeTab: "grupos" | "perfil";
  onTabChange: (tab: "grupos" | "perfil") => void;
}

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  return (
    <div className="shrink-0 border-t border-gray-100 bg-white px-6 py-2.5 flex items-center justify-around sm:justify-center sm:gap-16">
      {/* Tab 1: Grupos */}
      <button
        type="button"
        onClick={() => onTabChange("grupos")}
        className={`flex flex-col items-center gap-1 py-1.5 px-6 rounded-2xl transition-all cursor-pointer ${
          activeTab === "grupos"
            ? "bg-[#EEEAFF] text-[#6C5CE7]"
            : "text-gray-400 hover:text-gray-600"
        }`}
      >
        <Users className="w-5 h-5" />
        <span className="text-[11px] font-medium">Grupos</span>
      </button>

      {/* Tab 2: Perfil */}
      <button
        type="button"
        onClick={() => onTabChange("perfil")}
        className={`flex flex-col items-center gap-1 py-1 px-4 rounded-2xl transition-all cursor-pointer ${
          activeTab === "perfil"
            ? "bg-[#EEEAFF] text-[#6C5CE7]"
            : "text-gray-400 hover:text-gray-600"
        }`}
      >
        <User className="w-5 h-5" />
        <span className="text-[11px] font-medium">Perfil</span>
      </button>
    </div>
  );
}
