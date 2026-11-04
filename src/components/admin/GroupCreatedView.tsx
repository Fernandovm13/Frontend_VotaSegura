"use client";

import React, { useState } from "react";
import { X, Check, Copy, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface GroupCreatedViewProps {
  groupName?: string;
  groupCode?: string;
  onClose: () => void;
  onCreateFirstElection: () => void;
}

export function GroupCreatedView({
  groupName = "Consejo Estudiantil 2026",
  groupCode = "K7P-2QX",
  onClose,
  onCreateFirstElection,
}: GroupCreatedViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(groupCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="flex-1 flex flex-col justify-between py-2 animate-fade-in w-full">
      <div>
        {/* Top Header with Close X */}
        <div className="mb-4">
          <button
            onClick={onClose}
            type="button"
            className="w-10 h-10 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-700 shadow-sm hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Badge */}
        <div className="flex justify-center mb-3">
          <span className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 border border-emerald-200/60">
            <Check className="w-3.5 h-3.5" />
            Grupo creado
          </span>
        </div>

        {/* Group Name & Subtitle */}
        <h1 className="text-xl font-bold text-center text-[#1E1B2E] tracking-tight mb-1">
          {groupName}
        </h1>
        <p className="text-xs text-gray-400 font-normal text-center mb-6 max-w-[240px] mx-auto leading-relaxed">
          Comparte este código con los miembros para que se unan.
        </p>

        {/* Code Container Card */}
        <div className="p-6 bg-white rounded-3xl border border-gray-100/90 shadow-sm text-center mb-6">
          <span className="text-xs text-gray-400 mb-3 block font-normal">
            Código de invitación
          </span>

          <div className="text-3xl font-bold tracking-[0.2em] text-[#6C5CE7] mb-4 font-sans select-all">
            {groupCode}
          </div>

          <span className="text-[11px] text-gray-400 font-normal block">
            Válido hasta que lo desactives
          </span>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="w-4 h-4 mr-2" />
                ¡Código copiado!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-2" />
                Copiar código
              </>
            )}
          </Button>

          <button
            type="button"
            onClick={onCreateFirstElection}
            className="w-full border border-gray-200/90 bg-white font-medium text-sm text-gray-700 py-3.5 rounded-2xl hover:bg-gray-50 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm active:scale-[0.99]"
          >
            <Plus className="w-4 h-4 text-gray-500" />
            Crear primera elección
          </button>
        </div>
      </div>
    </div>
  );
}
