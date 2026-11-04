"use client";

import React, { useState } from "react";
import { ChevronLeft, Ticket } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface JoinGroupViewProps {
  onBack: () => void;
  onJoin: (code: string) => void;
  onSkip: () => void;
}

export function JoinGroupView({ onBack, onJoin, onSkip }: JoinGroupViewProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Remove all non-alphanumeric chars
    let cleaned = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    // Auto-add hyphen if length > 3
    if (cleaned.length > 3) {
      cleaned = cleaned.slice(0, 3) + "-" + cleaned.slice(3);
    }
    setCode(cleaned);
    if (error) setError(null);
  };

  const isComplete = code.length === 7;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError("Por favor escribe el código de invitación.");
      return;
    }
    if (!isComplete) {
      setError("El código está incompleto. Debe tener 6 caracteres (ejemplo: ABC-123).");
      return;
    }
    setError(null);
    onJoin(code);
  };

  return (
    <div className="flex-1 flex flex-col justify-between py-2 animate-fade-in w-full">
      <div>
        {/* Back Button */}
        <div className="mb-6">
          <button
            onClick={onBack}
            type="button"
            className="w-10 h-10 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-700 shadow-sm hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
            aria-label="Volver"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>

        {/* Icon Badge */}
        <div className="w-12 h-12 rounded-2xl bg-[#EEEAFF] flex items-center justify-center mb-5 shadow-sm">
          <Ticket className="w-6 h-6 text-[#6C5CE7]" />
        </div>

        {/* Header */}
        <h1 className="text-2xl font-bold text-[#1E1B2E] tracking-tight mb-1">
          Únete a un grupo
        </h1>
        <p className="text-sm text-gray-400 mb-8 max-w-[280px] leading-relaxed">
          Escribe el código de invitación que te compartió quien organiza.
        </p>

        {/* Big Code Input */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <input
              type="text"
              value={code}
              onChange={handleChange}
              placeholder="ABC-123"
              maxLength={7}
              className={`w-full bg-white border ${
                error ? "border-red-300" : isComplete ? "border-emerald-500" : "border-gray-200/90"
              } rounded-3xl py-5 text-center font-bold text-2xl tracking-[0.25em] text-[#1E1B2E] placeholder:text-gray-300 placeholder:font-semibold focus:outline-none focus:border-[#6C5CE7] focus:ring-4 focus:ring-[#6C5CE7]/12 transition-all shadow-sm uppercase`}
            />
          </div>

          {/* Dynamic Helper Text */}
          <p className="text-xs text-center text-gray-400 font-normal">
            {code.length} de 7 caracteres · formato XXX-XXX
          </p>

          {error && (
            <p className="text-xs text-red-500 font-medium text-center bg-red-50 border border-red-100 rounded-xl py-2 px-3">
              {error}
            </p>
          )}

          {/* Primary Submit Button */}
          <div className="pt-4">
            <Button type="submit">
              Unirme al grupo
            </Button>
          </div>
        </form>
      </div>

      {/* Secondary Text Link */}
      <div className="pt-6 text-center">
        <Button variant="text" onClick={onSkip} fullWidth={false}>
          Ahora no
        </Button>
      </div>
    </div>
  );
}
