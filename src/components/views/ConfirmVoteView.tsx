"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Shield, Fingerprint, Lock, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Candidate, Election } from "@/types";
import { useApp } from "@/context/AppContext";
import {
  authenticateWithBiometric,
  isBiometricAvailable,
  hasBiometricCredential,
} from "@/services/biometricService";

interface ConfirmVoteViewProps {
  candidate: Candidate;
  election?: Election;
  onBack: () => void;
  onChangeCandidate: () => void;
  onConfirm: (receiptCode: string) => void;
}

export function ConfirmVoteView({
  candidate,
  election,
  onBack,
  onChangeCandidate,
  onConfirm,
}: ConfirmVoteViewProps) {
  const { castVote, biometricsEnabled, currentUser } = useApp();
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bioAvailable, setBioAvailable] = useState(false);

  const electionId = election?.id || "";

  // Determinar si el usuario tiene biometría registrada
  const hasBioRegistered =
    !!biometricsEnabled ||
    !!currentUser?.biometricEnabled ||
    hasBiometricCredential(currentUser?.email);

  // Check if biometric hardware is available on this device
  useEffect(() => {
    if (hasBioRegistered) {
      isBiometricAvailable().then((supported) => {
        setBioAvailable(supported);
      });
    } else {
      setBioAvailable(false);
    }
  }, [biometricsEnabled, currentUser?.biometricEnabled, currentUser?.email, hasBioRegistered]);

  const router = useRouter();

  const handleConfirmVote = async () => {
    if (isAuthenticating || !electionId) return;
    setError(null);

    if (!hasBioRegistered) {
      setError("No tienes una huella registrada. Ve a tu perfil y regístrala antes de votar.");
      return;
    }

    setIsAuthenticating(true);

    try {
      // Autenticación OBLIGATORIA con sensor de huella (WebAuthn / FIDO2)
      const targetEmail =
        currentUser?.email ||
        (typeof window !== "undefined" ? localStorage.getItem("vs_saved_email") : null) ||
        undefined;

      const bioResult = await authenticateWithBiometric(targetEmail);
      if (!bioResult.success) {
        setError("No se pudo verificar tu huella. Por favor intenta de nuevo.");
        setIsAuthenticating(false);
        return;
      }

      // Solo si la huella fue verificada exitosamente en el sensor, se emite el voto
      const receipt = await castVote(electionId, candidate.id, election);
      onConfirm(receipt);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.toLowerCase().includes("cancel") || msg.toLowerCase().includes("notallowed") || msg.toLowerCase().includes("abort")) {
        setError("Verificación cancelada. Vuelve a intentarlo y coloca tu huella en el sensor.");
      } else {
        setError(msg || "No se pudo verificar la huella. Intenta de nuevo.");
      }
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between py-2 animate-fade-in w-full">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={onBack}
            type="button"
            className="w-10 h-10 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-700 shadow-sm hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
            aria-label="Volver"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold text-[#1E1B2E]">Confirmar voto</h2>
          <div className="w-10" />
        </div>

        {/* Candidate Summary Card */}
        <div className="bg-white rounded-3xl p-5 border border-gray-100/90 shadow-sm text-center mb-5">
          <span className="text-xs font-normal text-gray-400 block mb-3">
            Votarás por
          </span>

          {candidate.avatarUrl ? (
            <img
              src={candidate.avatarUrl}
              alt={candidate.name}
              className="w-16 h-16 rounded-full object-cover mx-auto mb-3 border-2 border-[#6C5CE7]/15 shadow-sm"
              onError={(e) => {
                e.currentTarget.style.display = "none";
                const fallback = e.currentTarget.parentElement?.querySelector(".avatar-fallback");
                if (fallback) (fallback as HTMLElement).style.display = "flex";
              }}
            />
          ) : null}
          <div
            className="avatar-fallback w-16 h-16 rounded-full bg-[#EEEAFF] text-[#6C5CE7] font-bold text-xl items-center justify-center mx-auto mb-3 border-2 border-[#6C5CE7]/15 shadow-sm"
            style={{ display: candidate.avatarUrl ? "none" : "flex" }}
          >
            {candidate.name.charAt(0)}
          </div>

          <h3 className="text-lg font-bold text-[#1E1B2E] mb-1">
            {candidate.name}
          </h3>

          {candidate.description && (
            <p className="text-xs text-gray-400 font-normal max-w-[220px] mx-auto leading-relaxed mb-2">
              {candidate.description}
            </p>
          )}

          <p className="text-xs font-medium text-gray-400 mb-3">
            {election?.title || ""}
          </p>

          <button
            type="button"
            onClick={onChangeCandidate}
            className="text-xs font-semibold text-[#6C5CE7] hover:underline cursor-pointer"
          >
            Cambiar selección
          </button>
        </div>

        {/* Security Note */}
        <div className="flex items-start gap-2.5 px-1 mb-6">
          <Shield className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
          <p className="text-xs text-gray-400 font-normal leading-relaxed">
            Tu voto es secreto y está protegido de forma segura. Es obligatorio verificar tu huella para confirmar.
          </p>
        </div>

        {/* Error message */}
        {error && (
          <p className="text-xs text-red-500 font-medium text-center bg-red-50 border border-red-100 rounded-xl py-2 px-3 mb-4">
            {error}
          </p>
        )}

        {/* Estado biométrico del votante */}
        {!hasBioRegistered ? (
          <div className="flex flex-col items-center justify-center my-4 text-center gap-3 bg-amber-50/70 border border-amber-200/80 rounded-3xl p-5">
            <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E1B2E] mb-1">Huella no registrada</p>
              <p className="text-xs text-gray-600 leading-relaxed max-w-[240px]">
                Para poder votar, primero debes registrar tu huella en tu perfil. Es un requisito de seguridad.
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push("/profile")}
              className="mt-1 px-4 py-2 bg-[#6C5CE7] text-white text-xs font-semibold rounded-xl hover:bg-[#5A4BD6] transition-all cursor-pointer shadow-sm shadow-[#6C5CE7]/20"
            >
              Registrar huella en mi perfil
            </button>
          </div>
        ) : bioAvailable ? (
          <div className="flex flex-col items-center justify-center my-4">
            <button
              type="button"
              onClick={handleConfirmVote}
              disabled={isAuthenticating}
              className={`w-20 h-20 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-sm ${
                isAuthenticating
                  ? "bg-[#6C5CE7] text-white scale-105 animate-pulse"
                  : "bg-[#EEEAFF] text-[#6C5CE7] hover:bg-[#E2DAFF] active:scale-95 shadow-[#6C5CE7]/10"
              }`}
            >
              <Fingerprint className="w-10 h-10" />
            </button>
            <span className="text-xs text-gray-400 font-normal mt-2.5">
              {isAuthenticating
                ? "Verificando tu huella..."
                : "Toca el sensor de huella para confirmar tu voto"}
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center my-4 text-center gap-2 bg-gray-50 border border-gray-100 rounded-3xl p-4">
            <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center text-gray-400">
              <Lock className="w-7 h-7" />
            </div>
            <p className="text-xs text-gray-500 max-w-[230px]">
              Usa el botón de abajo para verificar tu identidad y confirmar tu voto.
            </p>
          </div>
        )}
      </div>

      {/* Primary Action Button */}
      <div className="pt-4">
        {!hasBioRegistered ? (
          <Button onClick={() => router.push("/profile")} variant="outline">
            <AlertTriangle className="w-5 h-5 mr-2 inline-block text-amber-500" />
            Ir a registrar huella para votar
          </Button>
        ) : (
          <Button onClick={handleConfirmVote} disabled={isAuthenticating}>
            <Fingerprint className="w-5 h-5 mr-2 inline-block" />
            {isAuthenticating ? "Verificando huella..." : "Confirmar voto con huella"}
          </Button>
        )}
      </div>
    </div>
  );
}
