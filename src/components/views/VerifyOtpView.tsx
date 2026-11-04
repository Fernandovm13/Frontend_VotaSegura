"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronLeft, Mail, RefreshCw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { authApi } from "@/services/api";

interface VerifyOtpViewProps {
  email?: string;
  onBack: () => void;
  onVerified: (code: string) => void;
}

export function VerifyOtpView({
  email: emailProp = "",
  onBack,
  onVerified,
}: VerifyOtpViewProps) {
  // Retrieve otpId and email from sessionStorage (set during registration)
  const [otpId, setOtpId] = useState<string>("");
  const [email, setEmail] = useState(emailProp);
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendMsg, setResendMsg] = useState<string | null>(null);

  useEffect(() => {
    const storedOtpId = sessionStorage.getItem("vs_otp_id") || "";
    const storedEmail = sessionStorage.getItem("vs_otp_email") || emailProp;
    if (storedOtpId) setOtpId(storedOtpId);
    if (storedEmail) setEmail(storedEmail);
    inputRefs.current[0]?.focus();
  }, [emailProp]);

  const handleChange = (index: number, value: string) => {
    const char = value.slice(-1);
    if (char && !/^\d$/.test(char)) return;

    const newDigits = [...digits];
    newDigits[index] = char;
    setDigits(newDigits);

    if (char && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (!digits[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pastedData) {
      const newDigits = [...digits];
      for (let i = 0; i < 6; i++) {
        newDigits[i] = pastedData[i] || "";
      }
      setDigits(newDigits);
      const nextIndex = Math.min(pastedData.length, 5);
      inputRefs.current[nextIndex]?.focus();
    }
  };

  const code = digits.join("");
  const isComplete = code.length === 6;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length < 6) {
      setError("Por favor completa los 6 dígitos del código de verificación.");
      return;
    }
    if (!otpId) {
      setError("No se encontró la sesión del código. Por favor haz clic en 'Reenviar código'.");
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      await authApi.verifyOtp(otpId, code);
      sessionStorage.removeItem("vs_otp_id");
      sessionStorage.removeItem("vs_otp_email");
      onVerified(code);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Código OTP inválido o expirado";
      setError(msg);
      setDigits(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email || isResending) return;
    setIsResending(true);
    setResendMsg(null);
    setError(null);
    try {
      const result = await authApi.requestOtp(email, "verificacion_cuenta");
      setOtpId(result.otpId);
      sessionStorage.setItem("vs_otp_id", result.otpId);
      setResendMsg("Se reenvió el código a tu correo.");
      setDigits(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al reenviar el código";
      setError(msg);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between py-2 animate-fade-in w-full">
      <div>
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

        <div className="w-12 h-12 rounded-2xl bg-[#EEEAFF] flex items-center justify-center mb-5 shadow-sm">
          <Mail className="w-6 h-6 text-[#6C5CE7]" />
        </div>

        <h1 className="text-2xl font-bold text-[#1E1B2E] tracking-tight mb-1">
          Revisa tu correo
        </h1>
        <p className="text-sm text-gray-400 mb-8 max-w-[270px]">
          Enviamos un código de 6 dígitos a{" "}
          <span className="text-gray-700 font-medium">{email}</span>
        </p>

        <form onSubmit={handleSubmit}>
          <div className="flex justify-between items-center gap-1.5 sm:gap-2 mb-8" onPaste={handlePaste}>
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className={`w-11 sm:w-12 h-14 bg-white border ${
                  digit
                    ? "border-[#6C5CE7] bg-[#EEEAFF]/20"
                    : "border-gray-200"
                } rounded-2xl text-center font-semibold text-xl text-gray-800 focus:outline-none focus:border-[#6C5CE7] focus:ring-4 focus:ring-[#6C5CE7]/12 transition-all shadow-sm`}
              />
            ))}
          </div>

          <p className="text-xs text-center text-gray-400 mb-6 font-normal">
            Ingresa los 6 dígitos numéricos recibidos
          </p>

          <div className="flex justify-center mb-6">
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending}
              className="inline-flex items-center gap-2 text-sm text-[#6C5CE7] font-medium hover:underline cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isResending ? "animate-spin" : ""}`} />
              {isResending ? "Reenviando..." : "Reenviar código"}
            </button>
          </div>

          {resendMsg && (
            <p className="text-xs text-emerald-600 font-medium text-center bg-emerald-50 rounded-xl py-2 px-3 mb-3 border border-emerald-100">
              {resendMsg}
            </p>
          )}

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200/80 rounded-2xl mb-4 text-left">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <p className="text-xs text-red-600 font-medium leading-tight">
                {error}
              </p>
            </div>
          )}

          <div className="pt-2">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Verificando..." : "Verificar"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
