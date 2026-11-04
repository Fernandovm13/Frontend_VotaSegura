"use client";

import React, { useState, useEffect } from "react";
import { Vote, Mail, Lock, Eye, EyeOff, Fingerprint, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useApp } from "@/context/AppContext";
import {
  hasBiometricCredential,
  isBiometricAvailable,
  authenticateWithBiometric,
} from "@/services/biometricService";
import { getSavedEmail } from "@/services/sessionService";

import { User } from "@/types";

interface LoginViewProps {
  onLoginSuccess: () => void;
  onBiometricLogin: (token?: string, user?: User) => void;
  onForgotPassword: () => void;
  onRegister: () => void;
}

export function LoginView({
  onLoginSuccess,
  onBiometricLogin,
  onForgotPassword,
  onRegister,
}: LoginViewProps) {
  const { login } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isBioLoading, setIsBioLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bioError, setBioError] = useState<string | null>(null);

  // Auto-fill saved email if available
  useEffect(() => {
    const saved = getSavedEmail();
    if (saved) {
      setEmail(saved);
    }
  }, []);

  // Only show biometric button if: credential is registered for THIS specific email AND device supports it
  const [showBioButton, setShowBioButton] = useState(false);
  useEffect(() => {
    const targetEmail = email || getSavedEmail() || "";
    if (targetEmail && hasBiometricCredential(targetEmail)) {
      isBiometricAvailable().then((ok) => setShowBioButton(ok));
    } else {
      setShowBioButton(false);
    }
  }, [email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Por favor escribe tu correo electrónico.");
      return;
    }
    if (!password) {
      setError("Por favor ingresa tu contraseña.");
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      await login(email, password);
      onLoginSuccess();
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : "Credenciales inválidas";
      const lower = raw.toLowerCase();
      if (lower.includes("disabled") || lower.includes("desactivad") || lower.includes("user is disabled")) {
        setError("Tu cuenta ha sido desactivada.");
      } else {
        setError(raw);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleBiometricLogin = async () => {
    if (isBioLoading) return;
    setBioError(null);
    setIsBioLoading(true);
    try {
      const targetEmail = email || getSavedEmail() || undefined;
      const result = await authenticateWithBiometric(targetEmail);
      if (result.success) {
        onBiometricLogin(result.token, result.user);
      } else {
        setBioError("Autenticación biométrica fallida. Usa tu contraseña.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error en autenticación biométrica";
      const lower = msg.toLowerCase();
      if (lower.includes("disabled") || lower.includes("desactivad") || lower.includes("user is disabled")) {
        setBioError("Tu cuenta ha sido desactivada.");
      } else if (lower.includes("cancel") || lower.includes("notallowed")) {
        setBioError("Autenticación cancelada.");
      } else {
        setBioError(msg);
      }
    } finally {
      setIsBioLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between py-0 animate-fade-in w-full">
      <div>
        <div className="w-10 h-10 rounded-2xl bg-[#EEEAFF] flex items-center justify-center mb-2 shadow-sm">
          <Vote className="w-5 h-5 text-[#6C5CE7]" />
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-[#1E1B2E] tracking-tight mb-0.5">
          Hola de nuevo
        </h1>
        <p className="text-xs text-gray-400 mb-3">
          Ingresa para ver tus elecciones.
        </p>

        <form onSubmit={handleSubmit} className="space-y-2.5">
          <Input
            label="Correo electrónico"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nombre@correo.com"
            leftIcon={Mail}
          />

          <div>
            <Input
              label="Contraseña"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresa tu contraseña"
              leftIcon={Lock}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-gray-400 hover:text-gray-600 focus:outline-none cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              }
            />
            <div className="text-right mt-1">
              <Button
                type="button"
                variant="text"
                onClick={onForgotPassword}
                fullWidth={false}
                className="text-xs"
              >
                ¿Olvidaste tu contraseña?
              </Button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-500 font-medium text-center bg-red-50 rounded-xl py-1.5 px-3">
              {error}
            </p>
          )}

          <div className="pt-0.5">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Iniciando sesión..." : "Iniciar sesión"}
            </Button>
          </div>
        </form>

        {/* Biometric login button */}
        {showBioButton && (
          <>
            <div className="relative flex items-center justify-center my-2.5">
              <div className="w-full border-t border-gray-200/60 absolute" />
              <span className="relative bg-[#F9F9FC] px-3 text-xs font-medium text-gray-400">
                o
              </span>
            </div>

            <button
              type="button"
              onClick={handleBiometricLogin}
              disabled={isBioLoading}
              className="w-full p-2.5 rounded-2xl border border-gray-100 bg-white flex items-center justify-between hover:border-gray-200 hover:shadow-sm active:scale-[0.99] transition-all cursor-pointer group text-left disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  isBioLoading
                    ? "bg-[#6C5CE7] text-white animate-pulse"
                    : "bg-[#EEEAFF] text-[#6C5CE7] group-hover:bg-[#E2DAFF]"
                }`}>
                  <Fingerprint className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-semibold text-gray-800 leading-tight">
                    {isBioLoading ? "Verificando huella..." : "Entrar con huella"}
                  </h4>
                  <p className="text-[11px] text-gray-400 font-normal mt-0.5">
                    {isBioLoading ? "Coloca tu dedo en el sensor" : "Más rápido, sin escribir contraseña"}
                  </p>
                </div>
              </div>
              {!isBioLoading && (
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
              )}
            </button>

            {bioError && (
              <p className="text-xs text-red-500 font-medium text-center bg-red-50 rounded-xl py-1.5 px-3 mt-2">
                {bioError}
              </p>
            )}
          </>
        )}
      </div>

      <div className="pt-3 pb-1 text-center">
        <p className="text-xs sm:text-sm text-gray-500">
          ¿Nuevo en VotaSegura?{" "}
          <Button variant="text" onClick={onRegister} fullWidth={false}>
            Crea una cuenta
          </Button>
        </p>
      </div>
    </div>
  );
}
