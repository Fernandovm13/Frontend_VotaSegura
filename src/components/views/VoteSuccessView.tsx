"use client";

import React, { useEffect } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import confetti from "canvas-confetti";

interface VoteSuccessViewProps {
  electionTitle?: string;
  receiptCode?: string;
  onReturnToGroups: () => void;
}

export function VoteSuccessView({
  electionTitle = "Presidencia del Consejo",
  receiptCode = "VS-8F3K-21",
  onReturnToGroups,
}: VoteSuccessViewProps) {
  useEffect(() => {
    // Trigger confetti on mount
    try {
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 },
        colors: ["#6C5CE7", "#A29BFE", "#10B981", "#F59E0B"],
      });
    } catch {
      // fallback if confetti canvas fails
    }
  }, []);

  return (
    <div className="flex-1 flex flex-col justify-between py-6 animate-fade-in w-full text-center">
      <div className="flex-1 flex flex-col items-center justify-center">
        {/* Soft Lila Large Check Circle */}
        <div className="w-20 h-20 rounded-full bg-[#EEEAFF] flex items-center justify-center text-[#6C5CE7] mb-6 shadow-sm shadow-[#6C5CE7]/10 animate-bounce">
          <Check className="w-10 h-10 stroke-[2.5]" />
        </div>

        {/* Title */}
        <h1 className="text-2xl font-bold text-[#1E1B2E] tracking-tight mb-2">
          Tu voto fue registrado
        </h1>

        {/* Secret vote explanation */}
        <p className="text-sm text-gray-400 font-normal max-w-[270px] leading-relaxed mb-8">
          Tu elección es secreta: nadie, ni quienes organizan, puede ver por quién votaste.
        </p>

        {/* Receipt Card */}
        <div className="w-full bg-white rounded-2xl p-4 border border-gray-100/90 shadow-sm space-y-3 mb-6 text-left">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-normal">Elección</span>
            <span className="text-xs font-semibold text-[#1E1B2E]">
              {electionTitle}
            </span>
          </div>

          <div className="border-t border-gray-100" />

          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-normal">Comprobante</span>
            <span className="text-xs font-mono font-bold text-gray-700 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-200/60 select-all">
              {receiptCode}
            </span>
          </div>
        </div>
      </div>

      {/* Primary Action Button */}
      <div className="w-full pt-4">
        <Button onClick={onReturnToGroups}>Volver a mis grupos</Button>
      </div>
    </div>
  );
}
