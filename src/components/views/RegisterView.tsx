"use client";

import React, { useState } from "react";
import { ChevronLeft, User, Mail, Lock, Eye, EyeOff, Check, Vote, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authApi } from "@/services/api";
import { sanitizePersonName } from "@/utils/sanitize";

interface RegisterViewProps {
  onBack: () => void;
  onSubmit: (data: { name: string; email: string }) => void;
  onLogin: () => void;
}

export function RegisterView({ onBack, onSubmit, onLogin }: RegisterViewProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"VOTANTE" | "ADMINISTRADOR">("VOTANTE");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isNameValid = name.trim().length >= 2;
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const showEmailError = email.length > 0 && !isEmailValid;
  // Backend requires: 12+ chars, 1 uppercase, 1 number, 1 special char
  const isPasswordValid =
    password.length >= 12 &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

  const canSubmit = isNameValid && isEmailValid && isPasswordValid;

  const DISPOSABLE_DOMAINS = [
    "tempmail.com", "yopmail.com", "guerrillamail.com", "mailinator.com",
    "10minutemail.com", "trashmail.com", "sharklasers.com", "getnada.com",
    "mohmal.com", "dispostable.com", "crazymailing.com", "fakemailgenerator.com",
    "throwawaymail.com", "burnermail.io", "maildrop.cc", "temp-mail.org",
    "emailondeck.com", "inboxkitten.com", "mytemp.email", "generator.email"
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Por favor escribe tu nombre completo.");
      return;
    }
    if (name.trim().length < 2) {
      setError("El nombre debe tener al menos 2 caracteres.");
      return;
    }
    if (!email.trim() || !isEmailValid) {
      setError("Por favor escribe un correo electrónico válido (ejemplo: nombre@correo.com).");
      return;
    }
    if (!password) {
      setError("Por favor escribe una contraseña.");
      return;
    }
    if (!isPasswordValid) {
      setError("La contraseña debe tener mínimo 12 caracteres, incluir al menos una mayúscula, un número y un símbolo (ej: !@#$).");
      return;
    }

    setError(null);
    setIsLoading(true);

    const cleanEmail = email.trim().toLowerCase();
    const domain = cleanEmail.split("@")[1] || "";

    // 1. Verificación rápida local de dominios temporales
    if (DISPOSABLE_DOMAINS.includes(domain)) {
      setError("No se permiten correos electrónicos temporales o desechables. Por favor usa un correo real.");
      setIsLoading(false);
      return;
    }

    // 2. Verificación en tiempo real con API externa Disify
    try {
      const res = await fetch(`https://disify.com/api/email/${encodeURIComponent(cleanEmail)}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.disposable === true) {
          setError("No se permiten correos electrónicos temporales o desechables. Por favor usa un correo real.");
          setIsLoading(false);
          return;
        }
      }
    } catch {
      // Si la API externa de frontend tiene timeout o falla de red, el backend hará la validación
    }

    try {
      await authApi.register(name, email, password, role);
      // Solicitar OTP de verificación de cuenta tras el registro
      const otpResult = await authApi.requestOtp(email, "verificacion_cuenta");
      sessionStorage.setItem("vs_otp_id", otpResult.otpId);
      sessionStorage.setItem("vs_otp_email", email);
      onSubmit({ name, email });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error en el registro";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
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

        {/* Header */}
        <h1 className="text-2xl font-bold text-[#1E1B2E] tracking-tight mb-1">
          Crea tu cuenta
        </h1>
        <p className="text-sm text-gray-400 mb-6">
          Solo te tomará un minuto.
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nombre completo"
            value={name}
            onChange={(e) => setName(sanitizePersonName(e.target.value))}
            placeholder="Ingresa tu nombre"
            leftIcon={User}
            isValid={isNameValid}
            rightIcon={
              isNameValid ? (
                <Check className="w-4 h-4 text-emerald-500" />
              ) : undefined
            }
          />

          <Input
            label="Correo electrónico"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nombre@correo.com"
            leftIcon={Mail}
            errorText={
              showEmailError
                ? "Revisa el formato, por ejemplo nombre@correo.com"
                : undefined
            }
          />

          <Input
            label="Contraseña"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Crea una contraseña"
            leftIcon={Lock}
            helperText="Mín. 12 caracteres, mayúscula, número y símbolo (ej: !@#$)."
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

          {/* Selector de Rol */}
          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-semibold text-[#1E1B2E] block">
              ¿Qué deseas hacer en VotaSegura?
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {/* Opción Votante */}
              <button
                type="button"
                onClick={() => setRole("VOTANTE")}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  role === "VOTANTE"
                    ? "border-[#6C5CE7] bg-[#F7F5FF] shadow-sm ring-1 ring-[#6C5CE7]"
                    : "border-gray-200 bg-white hover:border-gray-300"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      role === "VOTANTE"
                        ? "bg-[#6C5CE7] text-white"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    <Vote className="w-4 h-4" />
                  </div>
                  {role === "VOTANTE" && (
                    <div className="w-4 h-4 rounded-full bg-[#6C5CE7] text-white flex items-center justify-center">
                      <Check className="w-2.5 h-2.5" />
                    </div>
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#1E1B2E]">Votar</h4>
                  <p className="text-[11px] text-gray-500 leading-tight mt-0.5">
                    Participar como elector en las votaciones
                  </p>
                </div>
              </button>

              {/* Opción Administrador */}
              <button
                type="button"
                onClick={() => setRole("ADMINISTRADOR")}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  role === "ADMINISTRADOR"
                    ? "border-[#6C5CE7] bg-[#F7F5FF] shadow-sm ring-1 ring-[#6C5CE7]"
                    : "border-gray-200 bg-white hover:border-gray-300"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      role === "ADMINISTRADOR"
                        ? "bg-[#6C5CE7] text-white"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  {role === "ADMINISTRADOR" && (
                    <div className="w-4 h-4 rounded-full bg-[#6C5CE7] text-white flex items-center justify-center">
                      <Check className="w-2.5 h-2.5" />
                    </div>
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#1E1B2E]">Crear votación</h4>
                  <p className="text-[11px] text-gray-500 leading-tight mt-0.5">
                    Organizar y administrar grupos y elecciones
                  </p>
                </div>
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-500 font-medium text-center bg-red-50 rounded-xl py-2 px-3">
              {error}
            </p>
          )}

          <div className="pt-4">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Creando cuenta..." : "Crear cuenta"}
            </Button>
          </div>
        </form>
      </div>

      {/* Footer */}
      <div className="pt-6 text-center">
        <p className="text-sm text-gray-500">
          ¿Ya tienes cuenta?{" "}
          <Button variant="text" onClick={onLogin} fullWidth={false}>
            Inicia sesión
          </Button>
        </p>
      </div>
    </div>
  );
}
