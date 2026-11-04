"use client";

import React from "react";
import { Vote } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface WelcomeViewProps {
  onStart: () => void;
  onLogin: () => void;
}

export function WelcomeView({ onStart, onLogin }: WelcomeViewProps) {
  return (
    <div className="flex-1 flex flex-col justify-between py-6 animate-fade-in w-full">
      <div className="flex-1 flex flex-col items-center justify-center text-center px-2">
        <div className="w-16 h-16 rounded-2xl bg-[#EEEAFF] flex items-center justify-center mb-8 shadow-sm">
          <Vote className="w-8 h-8 text-[#6C5CE7]" strokeWidth={2} />
        </div>

        <h1 className="text-2xl font-bold text-[#1E1B2E] tracking-tight mb-2">
          VotaSegura
        </h1>
        <p className="text-base font-medium text-gray-700 mb-2">
          Vota seguro, vota fácil.
        </p>
        <p className="text-sm text-gray-400 max-w-xs leading-relaxed">
          Elecciones privadas para tu grupo, desde cualquier dispositivo.
        </p>
      </div>

      <div className="w-full space-y-4 pt-4">
        <Button onClick={onStart}>Comenzar</Button>

        <p className="text-center text-sm text-gray-500">
          ¿Ya tienes cuenta?{" "}
          <Button variant="text" onClick={onLogin} fullWidth={false}>
            Inicia sesión
          </Button>
        </p>
      </div>
    </div>
  );
}
