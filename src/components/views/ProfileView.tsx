"use client";

import React, { useState, useEffect } from "react";
import {
  Fingerprint,
  ChevronRight,
  Check,
  LogOut,
  Pencil,
  Trash2,
  X,
  Loader2,
  AlertCircle,
  Vote,
  ShieldCheck,
} from "lucide-react";
import { BottomNav } from "@/components/ui/BottomNav";
import { useApp } from "@/context/AppContext";
import { authApi } from "@/services/api";
import { sanitizePersonName } from "@/utils/sanitize";
import {
  isBiometricAvailable,
  registerBiometric,
  clearBiometricCredential,
  hasBiometricCredential,
} from "@/services/biometricService";

interface ProfileViewProps {
  onGroupsTabClick: () => void;
  onLogout: () => void;
}

export function ProfileView({ onGroupsTabClick, onLogout }: ProfileViewProps) {
  const {
    currentUser,
    groups,
    receipts,
    biometricsEnabled,
    setBiometricsEnabled,
    loginWithToken,
    logout,
    updateProfile,
    refreshVoteHistory,
  } = useApp();

  const [isBioLocal, setIsBioLocal] = useState(
    biometricsEnabled || currentUser?.biometricEnabled || false
  );
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);
  const [deactivateError, setDeactivateError] = useState<string | null>(null);
  const [editName, setEditName] = useState(currentUser?.name || "");
  const [editError, setEditError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeactivating, setIsDeactivating] = useState(false);
  const [isBioLoading, setIsBioLoading] = useState(false);
  const [bioSupported, setBioSupported] = useState<boolean | null>(null); // null = checking
  const [bioError, setBioError] = useState<string | null>(null);

  // Sync vote history and receipts on profile mount
  useEffect(() => {
    refreshVoteHistory();
  }, [refreshVoteHistory]);

  // If currentUser is missing or has placeholder name but token exists, fetch profile from DB
  useEffect(() => {
    if ((!currentUser || currentUser.name === "Usuario") && typeof window !== "undefined") {
      const token = localStorage.getItem("vs_jwt_token");
      if (token) {
        loginWithToken(token).catch(() => {});
      }
    }
  }, [currentUser, loginWithToken]);

  // Keep editName in sync once currentUser loads
  useEffect(() => {
    if (currentUser?.name && (!editName || editName === "Usuario")) {
      setEditName(currentUser.name);
    }
  }, [currentUser?.name, editName]);

  // Check if device supports biometrics on mount
  useEffect(() => {
    isBiometricAvailable().then((supported) => {
      setBioSupported(supported);
    });
  }, []);

  // Sync local toggle state with context, backend user profile and specific user email
  useEffect(() => {
    const email = currentUser?.email;
    const isBioActive =
      !!biometricsEnabled ||
      !!currentUser?.biometricEnabled ||
      (!!email && hasBiometricCredential(email));
    setIsBioLocal(isBioActive);
  }, [biometricsEnabled, currentUser?.email, currentUser?.biometricEnabled]);

  const votedList = Object.entries(receipts).map(([, receipt]) => receipt);

  const initials = currentUser?.name && currentUser.name !== "Usuario"
    ? currentUser.name
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : currentUser?.email
    ? currentUser.email.charAt(0).toUpperCase()
    : "?";

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = editName.trim();
    if (!trimmed) {
      setEditError("Por favor ingresa tu nombre.");
      return;
    }
    if (trimmed.length < 2) {
      setEditError("El nombre debe tener al menos 2 letras.");
      return;
    }
    try {
      setIsSaving(true);
      setEditError(null);
      await updateProfile(trimmed);
      setIsEditModalOpen(false);
    } catch (err: any) {
      setEditError(err.message || "Error al actualizar perfil");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleBiometric = async () => {
    if (isBioLoading) return;
    setBioError(null);

    if (isBioLocal) {
      // Deactivate: clear local credential for this specific user
      clearBiometricCredential(currentUser?.email);
      setIsBioLocal(false);
      setBiometricsEnabled(false);
      return;
    }

    // Activate: register biometric with WebAuthn
    if (!bioSupported) {
      setBioError("Tu dispositivo no tiene sensor biométrico o no es compatible.");
      return;
    }

    if (!currentUser) {
      setBioError("Debes iniciar sesión para activar la biometría.");
      return;
    }

    setIsBioLoading(true);
    try {
      await registerBiometric(currentUser.id, currentUser.name, currentUser.email);
      setIsBioLocal(true);
      setBiometricsEnabled(true);
      setBioError(null);
    } catch (err: any) {
      const msg = err.message || "No se pudo registrar la biometría";
      if (msg.includes("cancel") || msg.includes("abort") || msg.includes("NotAllowed")) {
        setBioError("Registro cancelado. Vuelve a intentarlo.");
      } else {
        setBioError(msg);
      }
    } finally {
      setIsBioLoading(false);
    }
  };

  const handleOpenDeactivateModal = () => {
    setDeactivateError(null);
    setIsDeactivateModalOpen(true);
  };

  const handleConfirmDeactivate = async () => {
    try {
      setIsDeactivating(true);
      setDeactivateError(null);
      await authApi.deactivateAccount();
      setIsDeactivateModalOpen(false);
      logout();
      onLogout();
    } catch (err: any) {
      setDeactivateError(err.message || "Error al desactivar la cuenta");
    } finally {
      setIsDeactivating(false);
    }
  };

  const handleLogout = () => {
    logout();
    onLogout();
  };

  return (
    <div className="flex-1 flex flex-col h-full -m-4 sm:-m-6 md:-m-8 bg-[#F9F9FC] overflow-hidden animate-fade-in">
      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-4 pt-4 sm:px-6 sm:pt-6 md:px-8 md:pt-8 pb-4">
        {/* Profile Header */}
        <div className="text-center mb-6">
          {currentUser?.avatarUrl ? (
            <img
              src={currentUser.avatarUrl}
              alt={currentUser.name}
              className="w-20 h-20 rounded-full object-cover mx-auto mb-3 border border-[#6C5CE7]/10 shadow-sm"
              onError={(e) => {
                e.currentTarget.style.display = "none";
                const fallback = e.currentTarget.parentElement?.querySelector(".profile-avatar-fallback");
                if (fallback) (fallback as HTMLElement).style.display = "flex";
              }}
            />
          ) : null}
          <div
            className="profile-avatar-fallback w-20 h-20 rounded-full bg-[#EEEAFF] text-[#6C5CE7] font-bold text-xl items-center justify-center mx-auto mb-3 border border-[#6C5CE7]/10 shadow-sm"
            style={{ display: currentUser?.avatarUrl ? "none" : "flex" }}
          >
            {initials}
          </div>
          <div className="flex items-center justify-center gap-1.5 mb-0.5">
            <h1 className="text-xl font-bold text-[#1E1B2E] leading-tight">
              {currentUser?.name || "Usuario"}
            </h1>
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              title="Editar perfil"
              className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-all cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
            </button>
          </div>
          <p className="text-xs text-gray-400 font-normal">
            {currentUser?.email || ""}
          </p>
          <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold shadow-xs">
            {currentUser?.role === "administrador" ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#EEEAFF] text-[#6C5CE7] border border-[#6C5CE7]/20">
                <ShieldCheck className="w-3.5 h-3.5 text-[#6C5CE7]" />
                <span>Organizador / Administrador</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Vote className="w-3.5 h-3.5 text-emerald-600" />
                <span>Votante</span>
              </span>
            )}
          </div>
        </div>

        {/* Biometrics Switch Card */}
        <div className="mb-6">
          <div className={`p-4 rounded-2xl border bg-white flex items-center justify-between shadow-sm ${
            bioSupported === false ? "border-gray-100/50 opacity-60" : "border-gray-100/90"
          }`}>
            <div className="flex items-center gap-3.5">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                isBioLocal ? "bg-[#6C5CE7] text-white" : "bg-[#EEEAFF] text-[#6C5CE7]"
              }`}>
                {isBioLoading
                  ? <Loader2 className="w-5 h-5 animate-spin" />
                  : <Fingerprint className="w-5 h-5" />
                }
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#1E1B2E] leading-tight">
                  Huella digital
                </h4>
                <p className="text-xs text-gray-400 font-normal mt-0.5">
                  {bioSupported === null
                    ? "Verificando compatibilidad..."
                    : bioSupported === false
                    ? "No disponible en este dispositivo"
                    : isBioLocal
                    ? "Activa · Toca para desactivar"
                    : "Activa para entrar y votar"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleBiometric}
              disabled={isBioLoading || bioSupported === false || bioSupported === null}
              className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isBioLocal ? "bg-[#6C5CE7]" : "bg-gray-200"
              }`}
              aria-label="Toggle biometría"
            >
              <div
                className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                  isBioLocal ? "translate-x-6" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Error message */}
          {bioError && (
            <div className="mt-2 flex items-start gap-2 px-1">
              <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
              <p className="text-xs text-rose-500 font-normal leading-snug">{bioError}</p>
            </div>
          )}

          {/* Not supported message */}
          {bioSupported === false && (
            <div className="mt-2 flex items-start gap-2 px-1">
              <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-600 font-normal leading-snug">
                La autenticación biométrica requiere un dispositivo con sensor y HTTPS.
              </p>
            </div>
          )}
        </div>

        {/* Section 1: Grupos */}
        {groups.length > 0 && (
          <div className="mb-6">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-2">
              Grupos
            </span>

            <div className="bg-white rounded-2xl border border-gray-100/90 divide-y divide-gray-100 shadow-sm overflow-hidden">
              {groups.map((group) => (
                <div
                  key={group.id}
                  className="p-3.5 flex items-center justify-between hover:bg-gray-50/80 transition-colors cursor-pointer"
                  onClick={onGroupsTabClick}
                >
                  <span className="text-sm font-semibold text-[#1E1B2E]">
                    {group.name}
                  </span>

                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 font-medium">
                      {group.role}
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-300" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Section 2: Elecciones votadas */}
        {votedList.length > 0 && (
          <div className="mb-6">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-2">
              Elecciones votadas
            </span>

            <div className="bg-white rounded-2xl border border-gray-100/90 divide-y divide-gray-100 shadow-sm overflow-hidden">
              {votedList.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 flex items-center justify-between hover:bg-gray-50/80 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-full bg-[#EEEAFF] flex items-center justify-center text-[#6C5CE7] shrink-0">
                      <Check className="w-4 h-4 stroke-[2.5]" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-[#1E1B2E] leading-tight">
                        {item.electionTitle}
                      </h4>
                      <span className="text-xs text-gray-400 font-normal">
                        {item.groupName}
                      </span>
                    </div>
                  </div>

                  <span className="text-xs text-gray-400 font-normal shrink-0">
                    {item.date}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Account Actions Buttons */}
        <div className="py-2 flex flex-col items-center gap-3 mb-2">
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#6C5CE7] hover:text-[#5b4cc4] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>

          <button
            type="button"
            onClick={handleOpenDeactivateModal}
            disabled={isDeactivating}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-500 hover:text-rose-700 transition-colors cursor-pointer"
          >
            {isDeactivating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            Desactivar mi cuenta
          </button>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-xl border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#1E1B2E]">Editar Perfil</h3>
              <button
                type="button"
                onClick={() => { setIsEditModalOpen(false); setEditError(null); }}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1">Nombre completo</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => { setEditName(sanitizePersonName(e.target.value)); setEditError(null); }}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none transition-colors ${
                    editError ? "border-red-400 focus:border-red-400" : "border-gray-200 focus:border-[#6C5CE7]"
                  }`}
                  placeholder="Tu nombre completo"
                />
                <p className="text-[11px] text-gray-400 mt-1 ml-1">Mínimo 2 letras</p>
              </div>

              {editError && (
                <div className="flex items-center gap-2 px-3 py-2.5 bg-red-50 border border-red-200/80 rounded-xl">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <p className="text-xs text-red-600 font-medium">{editError}</p>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => { setIsEditModalOpen(false); setEditError(null); }}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-2.5 rounded-xl bg-[#6C5CE7] text-white text-xs font-semibold hover:bg-[#5b4cc4] flex items-center justify-center gap-1.5"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Guardar cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deactivate Account Confirmation Modal */}
      {isDeactivateModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-xl border border-gray-100">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center mx-auto mb-3 text-rose-500">
              <Trash2 className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-[#1E1B2E] text-center mb-1.5">
              ¿Desactivar tu cuenta?
            </h3>

            <p className="text-xs text-gray-500 text-center leading-relaxed mb-4">
              Esta acción es definitiva. Tu cuenta quedará desactivada y <strong className="text-gray-700">no podrás volver a registrarte con este mismo correo</strong> ni acceder a tus elecciones y votos.
            </p>

            {deactivateError && (
              <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200/80 rounded-xl mb-3">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <p className="text-xs text-red-600 font-medium">{deactivateError}</p>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleConfirmDeactivate}
                disabled={isDeactivating}
                className="w-full py-2.5 rounded-xl bg-rose-500 text-white text-xs font-semibold hover:bg-rose-600 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {isDeactivating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Sí, desactivar mi cuenta"}
              </button>
              <button
                type="button"
                onClick={() => { setIsDeactivateModalOpen(false); setDeactivateError(null); }}
                disabled={isDeactivating}
                className="w-full py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                Cancelar y conservar cuenta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pinned Bottom Nav */}
      <BottomNav
        activeTab="perfil"
        onTabChange={(tab) => {
          if (tab === "grupos") onGroupsTabClick();
        }}
      />
    </div>
  );
}
