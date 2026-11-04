"use client";

import React from "react";

interface MobileFrameProps {
  children: React.ReactNode;
  title?: string;
  showStatusBar?: boolean;
}

export function MobileFrame({ children }: MobileFrameProps) {
  return (
    <div className="relative mx-auto w-full min-h-[100dvh] md:min-h-0 md:max-w-[390px] md:h-[844px] bg-[#F9F9FC] rounded-none md:rounded-[44px] shadow-none md:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.12)] border-0 md:border-[8px] md:border-white ring-0 md:ring-1 md:ring-black/5 overflow-hidden flex flex-col transition-all">
      {/* Main Screen Content Area */}
      <div className="flex-1 overflow-y-auto px-5 pt-4 pb-5 flex flex-col bg-[#F9F9FC]">
        {children}
      </div>
    </div>
  );
}
