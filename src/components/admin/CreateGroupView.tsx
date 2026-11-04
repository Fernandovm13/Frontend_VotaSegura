"use client";

import React, { useState } from "react";
import { ChevronLeft, Users, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { sanitizeGroupName } from "@/utils/sanitize";

interface CreateGroupViewProps {
  onBack: () => void;
  onCreate: (groupName: string) => void;
}

export function CreateGroupView({ onBack, onCreate }: CreateGroupViewProps) {
  const [groupName, setGroupName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = sanitizeGroupName(e.target.value);
    if (clean.length <= 40) {
      setGroupName(clean);
      if (error) setError(null);
    }
  };

  const isValid = groupName.trim().length >= 3;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) {
      setError("Por favor escribe un nombre para el grupo (mínimo 3 caracteres).");
      return;
    }
    if (groupName.trim().length < 3) {
      setError(`El nombre del grupo debe tener al menos 3 caracteres (llevas ${groupName.trim().length}).`);
      return;
    }
    setError(null);
    onCreate(groupName.trim());
  };

  return (
    <div className="flex-1 flex flex-col justify-between py-2 animate-fade-in w-full">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <button
            onClick={onBack}
            type="button"
            className="w-10 h-10 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-700 shadow-sm hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
            aria-label="Volver"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold text-[#1E1B2E]">Nuevo grupo</h2>
          <div className="w-10" />
        </div>

        {/* Icon Badge */}
        <div className="w-12 h-12 rounded-2xl bg-[#EEEAFF] flex items-center justify-center mb-5 shadow-sm">
          <Users className="w-6 h-6 text-[#6C5CE7]" />
        </div>

        {/* Title & Subtitle */}
        <h1 className="text-2xl font-bold text-[#1E1B2E] tracking-tight mb-1">
          Crea tu grupo
        </h1>
        <p className="text-sm text-gray-400 font-normal mb-6 max-w-[270px] leading-relaxed">
          Después compartirás un código para que los miembros se unan.
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            label="Nombre del grupo *"
            value={groupName}
            onChange={handleChange}
            placeholder="Ej. Consejo Estudiantil 2026"
            helperText={
              groupName.length > 0 && groupName.trim().length < 3
                ? `⚠️ Falta información: debe tener al menos 3 caracteres (llevas ${groupName.trim().length})`
                : `${groupName.length} de 40 caracteres (mínimo 3)`
            }
            errorText={groupName.length > 0 && groupName.trim().length < 3 ? "Mínimo 3 caracteres requeridos" : undefined}
            isValid={isValid}
            maxLength={40}
          />

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 text-red-600 rounded-2xl text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-6">
            <Button type="submit">
              Crear grupo
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
