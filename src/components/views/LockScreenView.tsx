"use client";

import React, { useState, useEffect } from "react";
import { Lock, Eye, EyeOff, Fingerprint, LogOut, Loader2, ShieldCheck } from "lucide-react";
import { authApi } from "@/services/api";
import { useApp } from "@/context/AppContext";
import {
  hasBiometricCredential,
  isBiometricAvailable,
  authenticateWithBiometric,
} from "@/services/biometricService";

interface LockScreenViewProps {
  savedEmail: string;
  savedName: string;
  onUnlock: (token: string, keepUser?: boolean) => void;
  onSwitchAccount: () => void;
}

export function LockScreenView({
  savedEmail,
  savedName,
  onUnlock,
  onSwitchAccount,
}: LockScreenViewProps) {
  const { login } = useApp();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isBioLoading, setIsBioLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showBio, setShowBio] = useState(false);

  const initials = savedName
    ? savedName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : savedEmail.charAt(0).toUpperCase();

  useEffect(() => {
    if (hasBiometricCredential()) {
      isBiometricAvailable().then(setShowBio);
    }
  }, []);

  const handlePasswordUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setError(null);
    setIsLoading(true);
    try {
      const result = await login(savedEmail, password);
      onUnlock(result.token, true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.toLowerCase().includes("disabled") || msg.toLowerCase().includes("desactivad")) {
        setError("Tu cuenta ha sido desactivada.");
      } else {
        setError("Contraseña incorrecta. Inténtalo de nuevo.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleBiometricUnlock = async () => {
    if (isBioLoading) return;
    setError(null);
    setIsBioLoading(true);
    try {
      const result = await authenticateWithBiometric(savedEmail);
      if (result.success) {
        onUnlock(result.token || "", true);
      } else {
        setError("Autenticación biométrica fallida.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.toLowerCase().includes("cancel") || msg.toLowerCase().includes("notallowed")) {
        setError("Autenticación cancelada.");
      } else {
        setError("Error al verificar biometría.");
      }
    } finally {
      setIsBioLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-between py-6 animate-fade-in w-full">
      {/* Top section */}
      <div className="w-full flex flex-col items-center">
        {/* Lock icon badge */}
        <div className="relative mb-6">
          <div className="w-20 h-20 rounded-full bg-[#EEEAFF] text-[#6C5CE7] font-bold text-2xl flex items-center justify-center border-4 border-white shadow-md">
            {initials}
          </div>
          <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#6C5CE7] flex items-center justify-center border-2 border-white shadow-sm">
            <Lock className="w-3.5 h-3.5 text-white" />
          </div>
        </div>

        <h1 className="text-xl font-bold text-[#1E1B2E] mb-1">Sesión bloqueada</h1>
        <p className="text-sm text-gray-400 mb-1 font-normal">
          {savedName || "Tu cuenta"}
        </p>
        <p className="text-xs text-gray-400 mb-8 bg-gray-100 px-3 py-1 rounded-full">
          {savedEmail}
        </p>

        {/* Security indicator */}
        <div className="flex items-center gap-1.5 mb-6 text-xs text-emerald-600 font-medium bg-emerald-50 px-3 py-1.5 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5" />
          Verificación de identidad requerida
        </div>

        {/* Biometric unlock — shown first if available */}
        {showBio && (
          <button
            type="button"
            onClick={handleBiometricUnlock}
            disabled={isBioLoading}
            className={`w-full p-4 rounded-2xl border flex items-center gap-4 mb-4 transition-all cursor-pointer ${
              isBioLoading
                ? "bg-[#6C5CE7] border-[#6C5CE7] text-white animate-pulse"
                : "bg-white border-gray-100 hover:border-[#6C5CE7]/30 hover:shadow-sm active:scale-[0.99]"
            }`}
          >
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              isBioLoading ? "bg-white/20 text-white" : "bg-[#EEEAFF] text-[#6C5CE7]"
            }`}>
              {isBioLoading
                ? <Loader2 className="w-5 h-5 animate-spin" />
                : <Fingerprint className="w-5 h-5" />
              }
            </div>
            <div className="text-left">
              <p className={`text-sm font-semibold leading-tight ${isBioLoading ? "text-white" : "text-[#1E1B2E]"}`}>
                {isBioLoading ? "Coloca tu dedo en el sensor..." : "Desbloquear con huella"}
              </p>
              <p className={`text-xs mt-0.5 ${isBioLoading ? "text-white/70" : "text-gray-400"}`}>
                Más rápido y seguro
              </p>
            </div>
          </button>
        )}

        {/* Divider */}
        {showBio && (
          <div className="relative flex items-center justify-center w-full mb-4">
            <div className="w-full border-t border-gray-200/60 absolute" />
            <span className="relative bg-[#F9F9FC] px-3 text-xs font-medium text-gray-400">
              o ingresa tu contraseña
            </span>
          </div>
        )}

        {/* Password unlock */}
        <form onSubmit={handlePasswordUnlock} className="w-full space-y-3">
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Contraseña"
              autoFocus={!showBio}
              className="w-full px-4 py-3.5 pr-12 rounded-2xl border border-gray-200 text-sm focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/10 bg-white transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {error && (
            <p className="text-xs text-red-500 font-medium text-center bg-red-50 rounded-xl py-2 px-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading || !password}
            className="w-full py-3.5 rounded-2xl bg-[#6C5CE7] text-white text-sm font-semibold hover:bg-[#5b4cc4] active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Verificando...
              </>
            ) : (
              "Desbloquear"
            )}
          </button>
        </form>
      </div>

      {/* Switch account */}
      <button
        type="button"
        onClick={onSwitchAccount}
        className="flex items-center gap-2 text-xs font-medium text-gray-400 hover:text-gray-600 transition-colors cursor-pointer mt-6"
      >
        <LogOut className="w-3.5 h-3.5" />
        Iniciar sesión con otra cuenta
      </button>
    </div>
  );
}
