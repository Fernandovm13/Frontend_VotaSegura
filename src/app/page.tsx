"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { WelcomeView } from "@/components/views/WelcomeView";
import { RegisterView } from "@/components/views/RegisterView";
import { VerifyOtpView } from "@/components/views/VerifyOtpView";
import { LoginView } from "@/components/views/LoginView";
import { ForgotPasswordView } from "@/components/views/ForgotPasswordView";
import { JoinGroupView } from "@/components/views/JoinGroupView";
import { MyGroupsView } from "@/components/views/MyGroupsView";
import { GroupElectionsView } from "@/components/views/GroupElectionsView";
import { ElectionCandidatesView } from "@/components/views/ElectionCandidatesView";
import { ConfirmVoteView } from "@/components/views/ConfirmVoteView";
import { VoteSuccessView } from "@/components/views/VoteSuccessView";
import { ProfileView } from "@/components/views/ProfileView";
import { LockScreenView } from "@/components/views/LockScreenView";

// Admin Views
import { CreateGroupView } from "@/components/admin/CreateGroupView";
import { GroupCreatedView } from "@/components/admin/GroupCreatedView";
import { CreateElectionView } from "@/components/admin/CreateElectionView";
import { ElectionPanelView } from "@/components/admin/ElectionPanelView";
import { ElectionResultsView } from "@/components/admin/ElectionResultsView";

import { CheckCircle2, Loader2, WifiOff } from "lucide-react";
import { Group, Election, Candidate } from "@/types";
import { useApp } from "@/context/AppContext";
import { electionsApi, authApi } from "@/services/api";
import { getSavedEmail, getSavedName, hasSavedAccount } from "@/services/sessionService";

type ViewStep =
  | "welcome"
  | "register"
  | "verify-otp"
  | "login"
  | "forgot-password"
  | "join-group"
  | "my-groups"
  | "group-elections"
  | "candidates"
  | "confirm-vote"
  | "vote-success"
  | "profile"
  | "locked"
  // Admin Steps
  | "admin-create-group"
  | "admin-group-created"
  | "admin-create-election"
  | "admin-election-panel"
  | "admin-election-results";

export default function Home() {
  const {
    isAuthenticated,
    isLoadingAuth,
    currentRole,
    currentUser,
    joinGroup,
    createGroup,
    loadMyGroups,
    loadGroupElections,
    logout,
    loginWithToken,
    setAuthUser,
  } = useApp();

  const [currentStep, setCurrentStep] = useState<ViewStep>("welcome");
  const [userEmail, setUserEmail] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [selectedElection, setSelectedElection] = useState<Election | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [receiptCode, setReceiptCode] = useState<string>("");
  const [createdGroup, setCreatedGroup] = useState<Group | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    if (typeof window !== "undefined") {
      setIsOffline(!navigator.onLine);
      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);
    }
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // ── Inactivity timer ──────────────────────────────────────────────────────
  const INACTIVITY_MS = 5 * 60 * 1000; // 5 minutes
  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lockSession = useCallback(() => {
    if (!isAuthenticated) return;
    // Lock without clearing saved account
    logout(false);
    setCurrentStep("locked");
  }, [isAuthenticated, logout]);

  const resetInactivityTimer = useCallback(() => {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    inactivityTimer.current = setTimeout(lockSession, INACTIVITY_MS);
  }, [lockSession, INACTIVITY_MS]);

  useEffect(() => {
    if (!isAuthenticated) {
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
      return;
    }
    const events = ["mousemove", "mousedown", "keypress", "scroll", "touchstart", "click"];
    events.forEach((e) => document.addEventListener(e, resetInactivityTimer, { passive: true }));
    resetInactivityTimer();
    return () => {
      events.forEach((e) => document.removeEventListener(e, resetInactivityTimer));
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    };
  }, [isAuthenticated, resetInactivityTimer]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // After restoring session, navigate to my-groups automatically
  useEffect(() => {
    if (!isLoadingAuth && isAuthenticated) {
      setCurrentStep("my-groups");
      loadMyGroups().catch(() => {});
    } else if (!isLoadingAuth && !isAuthenticated && hasSavedAccount()) {
      // Has a saved account but no active session → show lock screen
      setCurrentStep("locked");
    }
  }, [isLoadingAuth, isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load elections when navigating to group-elections
  useEffect(() => {
    if (currentStep === "group-elections" && selectedGroup) {
      loadGroupElections(selectedGroup.id).catch(() => {});
    }
  }, [currentStep, selectedGroup]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoadingAuth) {
    return (
      <main className="h-screen w-full bg-[#F6F5F8] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#6C5CE7] animate-spin" />
      </main>
    );
  }

  const isAuthView = [
    "welcome",
    "register",
    "verify-otp",
    "login",
    "forgot-password",
    "locked",
    "join-group",
    "vote-success"
  ].includes(currentStep);

  return (
    <main className="min-h-[100dvh] w-full bg-[#F6F5F8] flex flex-col items-center justify-center p-0 sm:p-4 md:p-6 lg:p-8 overflow-x-hidden selection:bg-[#6C5CE7]/20 font-sans">
      {/* Responsive App Container */}
      <div
        className={`w-full h-[100dvh] sm:h-[880px] sm:max-h-[94vh] bg-[#F9F9FC] sm:rounded-3xl sm:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.08)] sm:border sm:border-gray-200/80 overflow-hidden flex flex-col relative transition-all duration-300 ${
          isAuthView
            ? "sm:max-w-md md:max-w-lg"
            : "sm:max-w-2xl md:max-w-3xl lg:max-w-4xl"
        }`}
      >
        {/* Offline Banner */}
        {isOffline && (
          <div className="bg-red-500 text-white text-xs font-medium py-2 px-4 flex items-center justify-center gap-2 animate-fade-in shadow-inner z-50">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>Sin conexión a internet. Modo fuera de línea activo.</span>
          </div>
        )}

        {/* Toast Banner */}
        {toastMessage && (
          <div className="absolute top-4 left-4 right-4 z-50 bg-[#1E1B2E] text-white text-xs font-medium py-3 px-4 rounded-2xl shadow-xl flex items-center justify-between animate-fade-in border border-white/10">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              {toastMessage}
            </span>
          </div>
        )}

        {/* View Router */}
        <div className="flex-1 flex flex-col p-4 pt-3 pb-3 sm:p-6 md:p-8 overflow-y-auto overscroll-contain">
          {currentStep === "welcome" && (
            <WelcomeView
              onStart={() => setCurrentStep("register")}
              onLogin={() => setCurrentStep("login")}
            />
          )}

          {currentStep === "register" && (
            <RegisterView
              onBack={() => setCurrentStep("welcome")}
              onSubmit={(data) => {
                setUserEmail(data.email);
                showToast(`Código enviado a ${data.email}`);
                setCurrentStep("verify-otp");
              }}
              onLogin={() => setCurrentStep("login")}
            />
          )}

          {currentStep === "verify-otp" && (
            <VerifyOtpView
              email={userEmail}
              onBack={() => setCurrentStep("register")}
              onVerified={(code) => {
                showToast(`¡Código ${code} verificado!`);
                setCurrentStep("join-group");
              }}
            />
          )}

          {currentStep === "login" && (
            <LoginView
              onLoginSuccess={() => {
                showToast("¡Sesión iniciada correctamente!");
                loadMyGroups().catch(() => {});
                setCurrentStep("my-groups");
              }}
              onBiometricLogin={async (token, user) => {
                if (token) {
                  try {
                    await loginWithToken(token, user);
                  } catch (e) {
                    console.error("Error setting up session after biometric login", e);
                  }
                }
                showToast("¡Autenticación biométrica exitosa!");
                loadMyGroups().catch(() => {});
                setCurrentStep("my-groups");
              }}
              onForgotPassword={() => setCurrentStep("forgot-password")}
              onRegister={() => setCurrentStep("register")}
            />
          )}

          {currentStep === "forgot-password" && (
            <ForgotPasswordView
              onBackToLogin={() => setCurrentStep("login")}
              onSuccess={() => {
                showToast("Contraseña restablecida con éxito");
                setCurrentStep("login");
              }}
            />
          )}

          {currentStep === "join-group" && (
            <JoinGroupView
              onBack={() => setCurrentStep(isAuthenticated ? "my-groups" : "welcome")}
              onSkip={() => setCurrentStep("my-groups")}
              onJoin={async (code) => {
                try {
                  await joinGroup(code);
                  showToast(`Te has unido al grupo con código ${code}`);
                  setCurrentStep("my-groups");
                } catch (e: unknown) {
                  const msg = e instanceof Error ? e.message : "Código de grupo inválido";
                  showToast(msg);
                }
              }}
            />
          )}

          {currentStep === "my-groups" && (
            <MyGroupsView
              onSelectGroup={(group) => {
                setSelectedGroup(group);
                setCurrentStep("group-elections");
              }}
              onJoinGroup={() => setCurrentStep("join-group")}
              // Solo el admin puede crear grupos
              onCreateGroup={
                currentRole === "administrador"
                  ? () => setCurrentStep("admin-create-group")
                  : undefined
              }
              onProfileClick={() => setCurrentStep("profile")}
            />
          )}

          {currentStep === "group-elections" && (
            <GroupElectionsView
              groupName={selectedGroup?.name}
              groupCode={selectedGroup?.code}
              groupId={selectedGroup?.id}
              membersCount={selectedGroup?.membersCount ?? 0}
              onBack={() => setCurrentStep("my-groups")}
              onSelectElection={async (election) => {
                // VOTANTE: activa → votar, cerrada → ver resultados
                setSelectedElection(election);
                if (election.status === "cerrada") {
                  setCurrentStep("admin-election-results");
                } else {
                  setCurrentStep("candidates");
                  try {
                    const full = await electionsApi.getElection(election.id);
                    setSelectedElection(full);
                  } catch {
                    // keep initial election
                  }
                }
              }}
              onViewPanel={async (election) => {
                // ADMIN: activa → panel de control, cerrada → resultados
                setSelectedElection(election);
                if (election.status === "cerrada") {
                  setCurrentStep("admin-election-results");
                } else {
                  setCurrentStep("admin-election-panel");
                  try {
                    const full = await electionsApi.getElection(election.id);
                    setSelectedElection(full);
                  } catch {
                    // keep initial election
                  }
                }
              }}
              onCreateElection={
                currentRole === "administrador"
                  ? () => setCurrentStep("admin-create-election")
                  : undefined
              }
            />
          )}

          {currentStep === "candidates" && (
            <ElectionCandidatesView
              election={selectedElection || undefined}
              groupCode={selectedGroup?.code}
              onBack={() => setCurrentStep("group-elections")}
              onContinue={(candidate) => {
                setSelectedCandidate(candidate);
                setCurrentStep("confirm-vote");
              }}
            />
          )}

          {currentStep === "confirm-vote" && selectedCandidate && (
            <ConfirmVoteView
              candidate={selectedCandidate}
              election={selectedElection || undefined}
              onBack={() => setCurrentStep("candidates")}
              onChangeCandidate={() => setCurrentStep("candidates")}
              onConfirm={(receipt) => {
                setReceiptCode(receipt);
                setCurrentStep("vote-success");
              }}
            />
          )}

          {currentStep === "vote-success" && (
            <VoteSuccessView
              electionTitle={selectedElection?.title || ""}
              receiptCode={receiptCode}
              onReturnToGroups={() => {
                setCurrentStep("my-groups");
                loadMyGroups().catch(() => {});
              }}
            />
          )}

          {currentStep === "profile" && (
            <ProfileView
              onGroupsTabClick={() => setCurrentStep("my-groups")}
              onLogout={() => {
                // Soft logout: keep saved account for fast unlock with password or fingerprint
                logout(false);
                showToast("Sesión cerrada");
                if (hasSavedAccount()) {
                  setCurrentStep("locked");
                } else {
                  setCurrentStep("welcome");
                }
              }}
            />
          )}

          {/* Lock Screen — shown after inactivity or when app reopens with saved account */}
          {currentStep === "locked" && (
            <LockScreenView
              savedEmail={getSavedEmail() || ""}
              savedName={getSavedName() || ""}
              onUnlock={async (token) => {
                const effectiveToken = token || localStorage.getItem("vs_jwt_token") || "";
                if (effectiveToken) {
                  try {
                    await loginWithToken(effectiveToken);
                  } catch (e) {
                    console.error("Error setting up session after unlock", e);
                  }
                }
                showToast("¡Bienvenido de nuevo!");
                loadMyGroups().catch(() => {});
                setCurrentStep("my-groups");
              }}
              onSwitchAccount={() => {
                // Full logout → clear everything → welcome
                logout(true);
                setCurrentStep("welcome");
              }}
            />
          )}

          {/* Admin Steps */}
          {currentStep === "admin-create-group" && (
            <CreateGroupView
              onBack={() => setCurrentStep("my-groups")}
              onCreate={async (name) => {
                try {
                  const group = await createGroup(name);
                  setCreatedGroup(group);
                  showToast(`¡Grupo "${name}" creado exitosamente!`);
                  setCurrentStep("admin-group-created");
                } catch (e: unknown) {
                  const msg = e instanceof Error ? e.message : "Error al crear el grupo";
                  showToast(msg);
                }
              }}
            />
          )}

          {currentStep === "admin-group-created" && createdGroup && (
            <GroupCreatedView
              groupName={createdGroup.name}
              groupCode={createdGroup.code}
              onClose={() => setCurrentStep("my-groups")}
              onCreateFirstElection={() => {
                setSelectedGroup(createdGroup);
                setCurrentStep("admin-create-election");
              }}
            />
          )}

          {currentStep === "admin-create-election" && (
            <CreateElectionView
              groupId={selectedGroup?.id || createdGroup?.id || ""}
              onBack={() => setCurrentStep("group-elections")}
              onPublish={(data) => {
                showToast(`¡Elección "${data.title}" publicada con éxito!`);
                if (selectedGroup) {
                  loadGroupElections(selectedGroup.id).catch(() => {});
                }
                loadMyGroups().catch(() => {});
                setCurrentStep("group-elections");
              }}
            />
          )}

          {currentStep === "admin-election-panel" && selectedElection && (
            <ElectionPanelView
              election={selectedElection}
              groupName={selectedGroup?.name}
              groupCode={selectedGroup?.code}
              onBack={() => setCurrentStep("group-elections")}
              onElectionClosed={(closed) => {
                setSelectedElection(closed);
                showToast("Elección cerrada. Resultados generados.");
                setCurrentStep("admin-election-results");
                if (selectedGroup) {
                  loadGroupElections(selectedGroup.id).catch(() => {});
                }
              }}
            />
          )}

          {currentStep === "admin-election-results" && selectedElection && (
            <ElectionResultsView
              electionId={selectedElection.id}
              onBack={() => setCurrentStep("group-elections")}
              onShare={() => {
                showToast("Enlace de resultados copiado al portapapeles");
              }}
            />
          )}
        </div>
      </div>
    </main>
  );
}

