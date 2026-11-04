"use client";

import React, { useState, useRef } from "react";
import { ChevronLeft, KeyRound, Mail, Lock, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authApi } from "@/services/api";

interface ForgotPasswordViewProps {
  onBackToLogin: () => void;
  onSuccess: () => void;
}

export function ForgotPasswordView({
  onBackToLogin,
  onSuccess,
}: ForgotPasswordViewProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [email, setEmail] = useState("");
  const [otpId, setOtpId] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Step 1: Request OTP for password recovery
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setErrorMsg("Por favor escribe un correo electrónico válido.");
      return;
    }
    setIsLoading(true);
    setErrorMsg("");
    try {
      const result = await authApi.requestOtp(email.trim(), "recuperacion_password");
      setOtpId(result.otpId);
      setStep(2);
    } catch (err: any) {
      setErrorMsg(err.message || "Error al enviar código");
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleOtpChange = (index: number, value: string) => {
    const char = value.slice(-1);
    if (char && !/^\d$/.test(char)) return;
    const newDigits = [...otpDigits];
    newDigits[index] = char;
    setOtpDigits(newDigits);
    if (errorMsg) setErrorMsg("");
    if (char && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const isOtpComplete = otpDigits.join("").length === 6;

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOtpComplete) {
      setErrorMsg("Por favor ingresa los 6 dígitos del código de verificación.");
      return;
    }
    setIsLoading(true);
    setErrorMsg("");
    try {
      const result = await authApi.verifyOtp(otpId, otpDigits.join(""));
      if (result.verificationToken) setVerificationToken(result.verificationToken);
      setStep(3);
    } catch (err: any) {
      setErrorMsg(err.message || "Código inválido");
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3: Reset Password
  const isPasswordValid =
    newPassword.length >= 12 &&
    /[A-Z]/.test(newPassword) &&
    /[0-9]/.test(newPassword) &&
    /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      setErrorMsg("Por favor escribe tu nueva contraseña.");
      return;
    }
    if (!isPasswordValid) {
      setErrorMsg("La contraseña debe tener al menos 12 caracteres, una mayúscula, un número y un símbolo especial (ej: !@#$).");
      return;
    }
    setIsLoading(true);
    setErrorMsg("");
    try {
      // Use verificationToken (from OTP verify) as resetToken
      await authApi.resetPassword(verificationToken || otpDigits.join(""), newPassword);
      setStep(4);
    } catch (err: any) {
      setErrorMsg(err.message || "Error al actualizar contraseña");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between py-2 animate-fade-in w-full">
      <div>
        {/* Back Button */}
        {step !== 4 && (
          <div className="mb-6">
            <button
              onClick={() => {
                if (step === 1) onBackToLogin();
                else setStep((prev) => (prev - 1) as 1 | 2 | 3);
              }}
              type="button"
              className="w-10 h-10 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-700 shadow-sm hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
              aria-label="Volver"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Icon */}
        <div className="w-12 h-12 rounded-2xl bg-[#EEEAFF] flex items-center justify-center mb-5 shadow-sm">
          <KeyRound className="w-6 h-6 text-[#6C5CE7]" />
        </div>

        {/* STEP 1: Enter Email */}
        {step === 1 && (
          <div>
            <h1 className="text-2xl font-bold text-[#1E1B2E] tracking-tight mb-1">
              Recuperar contraseña
            </h1>
            <p className="text-sm text-gray-400 mb-6">
              Ingresa tu correo para recibir un código de verificación.
            </p>

            <form onSubmit={handleRequestOtp} className="space-y-4">
              <Input
                label="Correo electrónico"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@correo.com"
                leftIcon={Mail}
                errorText={errorMsg}
              />

              <div className="pt-4">
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? "Enviando código..." : "Enviar código"}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* STEP 2: Enter OTP */}
        {step === 2 && (
          <div>
            <h1 className="text-2xl font-bold text-[#1E1B2E] tracking-tight mb-1">
              Código de verificación
            </h1>
            <p className="text-sm text-gray-400 mb-6">
              Ingresa el código de 6 dígitos enviado a{" "}
              <span className="text-gray-700 font-medium">{email}</span>
            </p>

            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <div className="flex justify-between items-center gap-1.5 sm:gap-2">
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      otpRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    className={`w-11 sm:w-12 h-14 bg-white border ${
                      digit ? "border-[#6C5CE7] bg-[#EEEAFF]/20" : "border-gray-200"
                    } rounded-2xl text-center font-semibold text-xl text-gray-800 focus:outline-none focus:border-[#6C5CE7] transition-all shadow-sm`}
                  />
                ))}
              </div>

              {errorMsg && (
                <p className="text-xs text-red-500 font-normal text-center">{errorMsg}</p>
              )}

              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Verificando..." : "Verificar código"}
              </Button>
            </form>
          </div>
        )}

        {/* STEP 3: New Password */}
        {step === 3 && (
          <div>
            <h1 className="text-2xl font-bold text-[#1E1B2E] tracking-tight mb-1">
              Nueva contraseña
            </h1>
            <p className="text-sm text-gray-400 mb-6">
              Crea una contraseña segura para tu cuenta.
            </p>

            <form onSubmit={handleResetPassword} className="space-y-4">
              <Input
                label="Nueva contraseña"
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                placeholder="Ingresa tu nueva contraseña"
                leftIcon={Lock}
                helperText="Mín. 12 caracteres, mayúscula, número y símbolo (ej: !@#$)."
                errorText={errorMsg}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-gray-400 hover:text-gray-600 focus:outline-none cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />

              <div className="pt-4">
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? "Actualizando..." : "Restablecer contraseña"}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* STEP 4: Success */}
        {step === 4 && (
          <div className="text-center py-6">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto mb-5 border border-emerald-200/60 shadow-sm">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <h1 className="text-2xl font-bold text-[#1E1B2E] tracking-tight mb-2">
              Contraseña actualizada
            </h1>
            <p className="text-sm text-gray-400 mb-8 max-w-[260px] mx-auto leading-relaxed">
              Tu contraseña se ha restablecido correctamente. Ya puedes iniciar sesión.
            </p>

            <Button onClick={onSuccess}>Iniciar sesión</Button>
          </div>
        )}
      </div>
    </div>
  );
}
