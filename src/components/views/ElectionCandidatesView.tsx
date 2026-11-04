"use client";

import React, { useState } from "react";
import { ChevronLeft, Lock, Check, ShieldCheck, ShieldAlert, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Candidate, Election } from "@/types";
import { useApp } from "@/context/AppContext";

// Format: "2026-10-06T12:00" → "06-10-2026 a las 12:00 horas"
function formatElectionDate(rawDate?: string): string {
  if (!rawDate) return "";
  try {
    const [datePart, timePart] = rawDate.split("T");
    const [year, month, day] = datePart.split("-");
    const time = timePart ? timePart.slice(0, 5) : "";
    return `${day}-${month}-${year} a las ${time} horas`;
  } catch {
    return rawDate;
  }
}

interface ElectionCandidatesViewProps {
  election?: Election;
  groupCode?: string;
  onBack: () => void;
  onContinue: (selectedCandidate: Candidate) => void;
}

export function ElectionCandidatesView({
  election,
  groupCode = "",
  onBack,
  onContinue,
}: ElectionCandidatesViewProps) {
  const { hasVoted, receipts, currentRole, canManageGroup } = useApp();
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(
    null
  );
  const [selectError, setSelectError] = useState<string | null>(null);

  const electionId = election?.id || "";
  const groupId = election?.groupId || "";
  const isAdmin = canManageGroup(groupId) || currentRole === "administrador";
  const userHasVoted = hasVoted(electionId);
  const isClosed = election?.status === "cerrada";
  const receiptInfo = receipts[electionId];

  const candidatesList = election?.candidates || [];

  const selectedCandidate = candidatesList.find(
    (c) => c.id === selectedCandidateId
  );

  const handleContinue = () => {
    if (!selectedCandidateId) {
      setSelectError("Debes elegir a un candidato antes de continuar.");
      return;
    }
    if (selectedCandidate && !userHasVoted && !isClosed && !isAdmin) {
      setSelectError(null);
      onContinue(selectedCandidate);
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

          <div className="bg-[#EEEAFF] text-[#6C5CE7] px-3.5 py-1 rounded-full text-xs font-semibold tracking-wider uppercase">
            {groupCode}
          </div>
        </div>

        {/* Status Row */}
        <div className="flex items-center gap-2 mb-1">
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 ${
              isClosed
                ? "bg-gray-100 text-gray-500"
                : "bg-emerald-50 text-emerald-600"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isClosed ? "bg-gray-400" : "bg-emerald-500"
              }`}
            />
            {isClosed ? "Cerrada" : "Activa"}
          </span>
          {election?.endDate && (
            <span className="text-xs text-gray-400 font-normal">
              {isClosed ? "Cerró el" : "Cierra el"} {formatElectionDate(election.endDate)}
            </span>
          )}

        </div>

        {/* Election Title */}
        <h1 className="text-2xl font-bold text-[#1E1B2E] tracking-tight mb-1">
          {election?.title || ""}
        </h1>

        {/* Notice Banners based on Rules */}
        {isAdmin ? (
          <div className="p-3.5 bg-purple-50/80 border border-purple-200/80 rounded-2xl mb-5 text-left flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#6C5CE7] shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-[#1E1B2E] leading-tight">
                Vista de Administrador
              </h4>
              <p className="text-[11px] text-gray-600 font-normal mt-0.5">
                Como organizador del grupo, administras el proceso y no emites voto en esta elección.
              </p>
            </div>
          </div>
        ) : userHasVoted ? (
          <div className="p-3.5 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl mb-5 text-left flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-emerald-900 leading-tight">
                Ya emitiste tu voto en esta elección
              </h4>
              <p className="text-[11px] text-emerald-700 font-normal mt-0.5">
                Tu elección es 100% secreta. Comprobante:{" "}
                <span className="font-mono font-bold">
                  {receiptInfo?.receiptCode || "VS-CONFIRMED"}
                </span>
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs text-gray-400 font-normal mb-5">
            <Lock className="w-3.5 h-3.5 text-gray-400" />
            <span>Elige una opción. Tu voto es secreto.</span>
          </div>
        )}

        {/* Candidates List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-6">
          {candidatesList.map((candidate) => {
            const isSelected = selectedCandidateId === candidate.id;
            const disabledStyle = userHasVoted || isClosed || isAdmin;

            return (
              <div
                key={candidate.id}
                onClick={() => {
                  if (!disabledStyle) {
                    setSelectedCandidateId(candidate.id);
                  }
                }}
                className={`p-4 bg-white rounded-2xl border transition-all flex items-center justify-between ${
                  disabledStyle
                    ? "opacity-80 border-gray-100 cursor-default"
                    : isSelected
                    ? "border-[#6C5CE7] ring-2 ring-[#6C5CE7]/15 shadow-sm cursor-pointer"
                    : "border-gray-100/90 hover:border-gray-200 cursor-pointer"
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0 pr-3">
                  {candidate.avatarUrl ? (
                    <img
                      src={candidate.avatarUrl}
                      alt={candidate.name}
                      className="w-11 h-11 rounded-full object-cover shrink-0 border border-gray-100"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                        const sibling = e.currentTarget.parentElement?.querySelector(".avatar-fallback");
                        if (sibling) (sibling as HTMLElement).style.display = "flex";
                      }}
                    />
                  ) : null}
                  <div
                    className="avatar-fallback w-11 h-11 rounded-full bg-[#EEEAFF] text-[#6C5CE7] font-bold text-base items-center justify-center shrink-0"
                    style={{ display: candidate.avatarUrl ? "none" : "flex" }}
                  >
                    {candidate.name.charAt(0)}
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#1E1B2E] leading-snug">
                      {candidate.name}
                    </h3>
                    {candidate.description && (
                      <p className="text-xs text-gray-400 font-normal mt-0.5 leading-snug line-clamp-2">
                        {candidate.description}
                      </p>
                    )}
                  </div>
                </div>

                {!disabledStyle && (
                  <div
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                      isSelected
                        ? "border-[#6C5CE7] bg-[#6C5CE7]"
                        : "border-gray-300 bg-white"
                    }`}
                  >
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Primary Action Button */}
      <div className="pt-4">
        {isAdmin || userHasVoted ? (
          <Button variant="outline" onClick={onBack}>
            Volver a elecciones
          </Button>
        ) : (
          <>
            {selectError && (
              <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200/80 rounded-2xl mb-3 text-left">
                <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                <p className="text-xs text-amber-700 font-medium leading-tight">{selectError}</p>
              </div>
            )}
            <Button
              onClick={handleContinue}
              disabled={isClosed}
            >
              Continuar
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
