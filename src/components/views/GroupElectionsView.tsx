"use client";

import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  Check,
  SlidersHorizontal,
  Plus,
  ShieldCheck,
  Loader2,
  Trash2,
  Pencil,
  X,
} from "lucide-react";
import { Election } from "@/types";
import { useApp } from "@/context/AppContext";
import { groupsApi } from "@/services/api";
import { sanitizeGroupName, sanitizeDescription } from "@/utils/sanitize";

// Calculate remaining time countdown
function getRemainingTime(endDate?: string): { text: string; isUrgent: boolean; isExpired: boolean } {
  if (!endDate) return { text: "", isUrgent: false, isExpired: false };
  try {
    const end = new Date(endDate).getTime();
    const now = new Date().getTime();
    const diff = end - now;

    if (diff <= 0) {
      return { text: "Finalizada", isUrgent: true, isExpired: true };
    }

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    const isUrgent = diff < 60 * 60 * 1000; // less than 1 hour

    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return { text: `Quedan ${days}d ${hours % 24}h`, isUrgent: false, isExpired: false };
    }

    if (hours > 0) {
      return { text: `Quedan ${hours}h ${minutes}m ${seconds}s`, isUrgent, isExpired: false };
    }

    return { text: `Quedan ${minutes}m ${seconds}s`, isUrgent: true, isExpired: false };
  } catch {
    return { text: "", isUrgent: false, isExpired: false };
  }
}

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

interface GroupElectionsViewProps {
  groupName?: string;
  groupCode?: string;
  groupId?: string;
  membersCount?: number;
  onBack: () => void;
  onSelectElection: (election: Election) => void;
  onViewPanel?: (election: Election) => void;
  onCreateElection?: () => void;
}

export function GroupElectionsView({
  groupName = "",
  groupCode = "",
  groupId = "",
  membersCount = 0,
  onBack,
  onSelectElection,
  onViewPanel,
  onCreateElection,
}: GroupElectionsViewProps) {
  const { elections, votedElectionIds, canManageGroup, currentRole, isLoadingElections, deleteGroup, loadMyGroups } = useApp();
  const [isDeleting, setIsDeleting] = React.useState(false);
  
  // Edit group state
  const [isEditModalOpen, setIsEditModalOpen] = React.useState(false);
  const [currentGroupName, setCurrentGroupName] = React.useState(groupName);
  const [editName, setEditName] = React.useState(groupName);
  const [editDesc, setEditDesc] = React.useState("");
  const [isSavingGroup, setIsSavingGroup] = React.useState(false);
  const [editGroupError, setEditGroupError] = React.useState<string | null>(null);
  const [liveMembersCount, setLiveMembersCount] = React.useState(membersCount);
  const [, setNowTick] = React.useState(Date.now());

  // Second-by-second live countdown ticker
  React.useEffect(() => {
    const timer = setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  React.useEffect(() => {
    setCurrentGroupName(groupName);
    setEditName(groupName);
  }, [groupName]);

  React.useEffect(() => {
    setLiveMembersCount(membersCount);
  }, [membersCount]);

  React.useEffect(() => {
    if (groupId) {
      groupsApi
        .getGroup(groupId)
        .then((g) => {
          if (g.membersCount !== undefined) {
            setLiveMembersCount(g.membersCount);
          }
        })
        .catch(() => {});
    }
  }, [groupId]);

  const isGroupAdmin = canManageGroup(groupId) || currentRole === "administrador";

  const handleUpdateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = editName.trim();
    if (!trimmed) {
      setEditGroupError("El nombre del grupo no puede estar vacío.");
      return;
    }
    if (trimmed.length < 3) {
      setEditGroupError("El nombre del grupo debe tener al menos 3 letras.");
      return;
    }
    if (!groupId) return;
    try {
      setEditGroupError(null);
      setIsSavingGroup(true);
      await groupsApi.updateGroup(groupId, trimmed, editDesc.trim());
      setCurrentGroupName(trimmed);
      await loadMyGroups();
      setIsEditModalOpen(false);
    } catch (err: any) {
      setEditGroupError(err.message || "Error al actualizar el grupo. Intenta de nuevo.");
    } finally {
      setIsSavingGroup(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!groupId) return;
    if (confirm(`¿Estás seguro de que deseas eliminar el grupo "${currentGroupName}"? Esta acción no se puede deshacer.`)) {
      try {
        setIsDeleting(true);
        await deleteGroup(groupId);
        onBack();
      } catch (err: any) {
        alert(err.message || "No se pudo eliminar el grupo.");
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const activeElections = elections.filter((e) => e.status === "activa");
  const closedElections = elections.filter((e) => e.status === "cerrada");

  const handleCardClick = (election: Election) => {
    if (isGroupAdmin) {
      if (onViewPanel) onViewPanel(election);
    } else {
      onSelectElection(election);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between py-2 animate-fade-in w-full">
      <div>
        {/* Top Header */}
        <div className="flex items-center justify-between mb-5">
          <button
            onClick={onBack}
            type="button"
            className="w-10 h-10 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-700 shadow-sm hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
            aria-label="Volver"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2">
            {isGroupAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(true)}
                  title="Editar grupo"
                  className="w-9 h-9 rounded-full bg-indigo-50 border border-indigo-100 text-[#6C5CE7] flex items-center justify-center hover:bg-indigo-100 transition-all cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleDeleteGroup}
                  disabled={isDeleting}
                  title="Eliminar grupo"
                  className="w-9 h-9 rounded-full bg-rose-50 border border-rose-100 text-rose-500 flex items-center justify-center hover:bg-rose-100 transition-all cursor-pointer"
                >
                  {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                </button>
              </>
            )}

            <div className="bg-[#EEEAFF] text-[#6C5CE7] px-3.5 py-1 rounded-full text-xs font-semibold tracking-wider uppercase flex items-center gap-1.5">
              {isGroupAdmin && <ShieldCheck className="w-3.5 h-3.5" />}
              {groupCode}
            </div>
          </div>
        </div>

        {/* Group Info */}
        <h1 className="text-2xl font-bold text-[#1E1B2E] tracking-tight mb-0.5">
          {currentGroupName}
        </h1>
        <p className="text-xs text-gray-400 font-normal mb-6">
          {liveMembersCount} {liveMembersCount === 1 ? "miembro" : "miembros"} {isGroupAdmin ? "· Administras este grupo" : ""}
        </p>

        {/* Sections */}
        {isLoadingElections ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 text-[#6C5CE7] animate-spin" />
          </div>
        ) : activeElections.length === 0 && closedElections.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-sm text-gray-400">No hay elecciones en este grupo.</p>
            {isGroupAdmin && (
              <p className="text-xs text-gray-300 mt-1">Crea la primera elección con el botón de abajo.</p>
            )}
          </div>
        ) : (
          <>
        {/* Section 1: Activas */}
        {activeElections.length > 0 && (
          <div className="mb-6">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-3">
              Activas
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {activeElections.map((election) => {
                const userVoted = votedElectionIds.has(election.id);
                const remaining = getRemainingTime(election.endDate);

                return (
                  <div
                    key={election.id}
                    onClick={() => handleCardClick(election)}
                    className="p-4 bg-white rounded-2xl border border-gray-100/90 shadow-sm hover:border-gray-200 hover:shadow-md transition-all cursor-pointer group"
                  >
                    {/* Status Bar */}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="bg-emerald-50 text-emerald-600 px-2.5 py-0.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Activa
                        </span>

                        {remaining.text && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${
                              remaining.isUrgent
                                ? "bg-amber-50 text-amber-600 border border-amber-200/60"
                                : "bg-purple-50 text-[#6C5CE7] border border-purple-100"
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            {remaining.text}
                          </span>
                        )}

                        {!isGroupAdmin && userVoted && (
                          <span className="text-xs text-gray-500 font-medium inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                            Ya votaste
                          </span>
                        )}
                      </div>

                      <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-gray-500 transition-colors shrink-0" />
                    </div>

                    {/* Title */}
                    <h3 className="text-base font-bold text-[#1E1B2E] leading-snug mb-1">
                      {election.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-gray-400 font-normal mb-3">
                      <Calendar className="w-3.5 h-3.5 text-gray-400" />
                      <span>
                        {election.endDate ? `Cierra el ${formatElectionDate(election.endDate)}` : "En curso"}{" "}
                        {election.candidates?.length
                          ? `· ${election.candidates.length} ${
                              election.candidates.length === 1
                                ? "candidato"
                                : "candidatos"
                            }`
                          : ""}
                      </span>
                    </div>

                    {/* Admin Panel Action */}
                    {isGroupAdmin && (
                      <div className="pt-2 border-t border-gray-100/60 flex items-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onViewPanel) onViewPanel(election);
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6C5CE7] hover:underline cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          Ver panel de administración
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 2: Cerradas */}
        {closedElections.length > 0 && (
          <div className="mb-6">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-3">
              Cerradas
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {closedElections.map((election) => {
                const userVoted = votedElectionIds.has(election.id);

                return (
                  <div
                    key={election.id}
                    onClick={() => handleCardClick(election)}
                    className="p-4 bg-white rounded-2xl border border-gray-100/90 shadow-sm hover:border-gray-200 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="bg-gray-100 text-gray-500 px-2.5 py-0.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                          Cerrada
                        </span>

                        {!isGroupAdmin && userVoted && (
                          <span className="text-xs text-gray-500 font-medium inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                            Ya votaste
                          </span>
                        )}
                      </div>

                      <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-gray-500 transition-colors" />
                    </div>

                    <h3 className="text-base font-bold text-[#1E1B2E] leading-snug mb-1">
                      {election.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-gray-400 font-normal">
                      <Calendar className="w-3.5 h-3.5 text-gray-400" />
                      <span>
                        {election.endDate ? `Cerró el ${formatElectionDate(election.endDate)}` : "Finalizada"}{" "}
                        {election.candidates?.length
                          ? `· ${election.candidates.length} ${
                              election.candidates.length === 1
                                ? "candidato"
                                : "candidatos"
                            }`
                          : ""}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        </>
        )}

        {/* Nueva Elección Button - Admin Only */}
        {isGroupAdmin && onCreateElection && (
          <button
            type="button"
            onClick={onCreateElection}
            className="w-full py-3.5 px-4 rounded-2xl border border-gray-200/90 bg-white font-medium text-sm text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm active:scale-[0.99] my-4"
          >
            <Plus className="w-4 h-4 text-gray-500" />
            Nueva elección
          </button>
        )}
      </div>

      {/* Edit Group Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-xl border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#1E1B2E]">Editar Grupo</h3>
              <button
                type="button"
                onClick={() => { setIsEditModalOpen(false); setEditGroupError(null); }}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateGroup} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1">Nombre del grupo</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => { setEditName(sanitizeGroupName(e.target.value)); setEditGroupError(null); }}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none transition-colors ${
                    editGroupError && editName.trim().length < 3 ? "border-red-400 focus:border-red-400" : "border-gray-200 focus:border-[#6C5CE7]"
                  }`}
                  placeholder="Ej: Jefes de Grupo"
                  maxLength={40}
                />
                <p className="text-[11px] text-gray-400 mt-1 ml-1">Mínimo 3 letras</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1">Descripción <span className="font-normal text-gray-400">(opcional)</span></label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(sanitizeDescription(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#6C5CE7] focus:outline-none h-20 resize-none"
                  placeholder="Descripción opcional del grupo..."
                />
              </div>

              {editGroupError && (
                <div className="flex items-center gap-2 px-3 py-2.5 bg-red-50 border border-red-200/80 rounded-xl">
                  <SlidersHorizontal className="w-4 h-4 text-red-500 shrink-0" />
                  <p className="text-xs text-red-600 font-medium">{editGroupError}</p>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => { setIsEditModalOpen(false); setEditGroupError(null); }}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingGroup}
                  className="flex-1 py-2.5 rounded-xl bg-[#6C5CE7] text-white text-xs font-semibold hover:bg-[#5b4cc4] flex items-center justify-center gap-1.5"
                >
                  {isSavingGroup ? <Loader2 className="w-4 h-4 animate-spin" /> : "Guardar cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
