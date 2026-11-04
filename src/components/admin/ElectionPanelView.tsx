"use client";

import React, { useState, useEffect } from "react";
import {
  ChevronLeft,
  Calendar,
  EyeOff,
  Loader2,
  Award,
  Share2,
  Check,
  Trash2,
  Pencil,
  X,
  Scale,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Election } from "@/types";
import { electionsApi } from "@/services/api";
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

interface ResultItem {
  id: string;
  name: string;
  votesCount: number;
  percentage: number;
  avatarUrl?: string;
  position: string;
  isWinner?: boolean;
  isTied?: boolean;
}

interface ElectionPanelViewProps {
  election?: Election;
  groupName?: string;
  groupCode?: string;
  onBack: () => void;
  onElectionClosed?: (closed: Election) => void;
  onCloseElection?: () => void;
}

export function ElectionPanelView({
  election,
  groupName = "",
  groupCode = "",
  onBack,
  onElectionClosed,
  onCloseElection,
}: ElectionPanelViewProps) {
  const { deleteElection, deleteCandidate } = useApp();
  const [currentElection, setCurrentElection] = useState<Election | undefined>(election);
  const [isClosing, setIsClosing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shared, setShared] = useState(false);

  // Edit election modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(election?.title || "");
  const [editDesc, setEditDesc] = useState(election?.description || "");
  const [editEndDate, setEditEndDate] = useState(election?.endDate || "");
  const [isSavingElection, setIsSavingElection] = useState(false);
  const [editModalError, setEditModalError] = useState<string | null>(null);

  useEffect(() => {
    setCurrentElection(election);
    setEditTitle(election?.title || "");
    setEditDesc(election?.description || "");
    setEditEndDate(election?.endDate || "");
  }, [election]);

  // Results state (loaded when election is closed)
  const [isLoadingResults, setIsLoadingResults] = useState(false);
  const [results, setResults] = useState<{
    totalVotos: number;
    ganador: ResultItem | null;
    empate: boolean;
    empatados: ResultItem[];
    candidatos: ResultItem[];
  } | null>(null);

  const handleUpdateElection = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setEditModalError("El título de la elección no puede estar vacío.");
      return;
    }
    if (trimmedTitle.length < 3) {
      setEditModalError("El título debe tener al menos 3 letras.");
      return;
    }
    if (!currentElection?.id) return;
    try {
      setEditModalError(null);
      setIsSavingElection(true);
      const updated = await electionsApi.updateElection(currentElection.id, {
        title: trimmedTitle,
        description: editDesc.trim(),
        fechaFin: editEndDate.trim(),
      });
      setCurrentElection(updated);
      setIsEditModalOpen(false);
    } catch (err: any) {
      setEditModalError(err.message || "Error al actualizar la elección. Intenta de nuevo.");
    } finally {
      setIsSavingElection(false);
    }
  };

  const handleDeleteCandidateItem = async (candidateId: string, candidateName: string) => {
    if (!currentElection?.id) return;
    if (confirm(`¿Estás seguro de que deseas eliminar al candidato "${candidateName}"?`)) {
      try {
        await deleteCandidate(currentElection.id, candidateId);
        setCurrentElection((prev) =>
          prev
            ? { ...prev, candidates: (prev.candidates || []).filter((c) => c.id !== candidateId) }
            : prev
        );
      } catch (err: any) {
        alert(err.message || "Error al eliminar candidato");
      }
    }
  };

  const handleDeleteElection = async () => {
    if (!currentElection?.id) return;
    if (confirm(`¿Estás seguro de que deseas eliminar la elección "${currentElection.title}"? Esta acción borrará la elección y sus votos.`)) {
      try {
        setIsDeleting(true);
        await deleteElection(currentElection.id);
        onBack();
      } catch (err: any) {
        setError(err.message || "No se pudo eliminar la elección");
      } finally {
        setIsDeleting(false);
      }
    }
  };

  // Load results if election is already closed when panel opens
  useEffect(() => {
    if (election?.status === "cerrada" && election.id) {
      setIsLoadingResults(true);
      electionsApi
        .getResults(election.id)
        .then((data) => {
          const sorted = [...data.candidatos].sort((a, b) => b.votesCount - a.votesCount);
          const maxVotes = sorted[0]?.votesCount || 0;
          const isTie = Boolean(
            data.empate ||
              (maxVotes > 0 && sorted.length > 1 && sorted[0].votesCount === sorted[1].votesCount)
          );
          const empatados: ResultItem[] = isTie
            ? sorted.filter((c) => c.votesCount === maxVotes)
            : [];
          const ganador: ResultItem | null =
            !isTie && data.ganador ? { ...data.ganador, isWinner: true } : null;
          const candidatos: ResultItem[] = data.candidatos.map((c) => ({
            ...c,
            isWinner: !isTie && data.ganador?.id === c.id,
            isTied: isTie && c.votesCount === maxVotes,
          }));
          setResults({
            totalVotos: data.totalVotos,
            ganador,
            empate: isTie,
            empatados,
            candidatos,
          });
        })
        .catch(() => {/* silently ignore */})
        .finally(() => setIsLoadingResults(false));
    }
  }, [election?.id, election?.status]);

  if (!election) {
    return (
      <div className="flex-1 flex flex-col justify-between py-2 animate-fade-in w-full">
        <div>
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={onBack}
              type="button"
              className="w-10 h-10 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-700 shadow-sm hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
              aria-label="Volver"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="text-base font-bold text-[#1E1B2E]">Panel de elección</h2>
            <div className="w-10" />
          </div>
          <div className="text-center py-16">
            <p className="text-sm text-gray-500">No se ha seleccionado ninguna elección.</p>
          </div>
        </div>
        <Button onClick={onBack} fullWidth>Volver a elecciones</Button>
      </div>
    );
  }

  const votesCast = election.votesCast || 0;
  // El admin no puede votar, se resta 1 del total de miembros
  const totalVoters = Math.max(0, (election.totalVoters || 0) - 1);
  const percentage = totalVoters > 0 ? Math.round((votesCast / totalVoters) * 100) : 0;
  const pending = Math.max(0, totalVoters - votesCast);
  const candidatesCount = election.candidates?.length || 0;
  const isClosed = election.status === "cerrada";

  // Verificar si ya expiró por fecha o si todos los miembros votaron
  const isExpired = election.endDate ? new Date() >= new Date(election.endDate) : false;
  const allVoted = totalVoters > 0 && votesCast >= totalVoters;
  // Solo se permite cerrar antes de tiempo si todos ya votaron (o si ya venció)
  const canClose = isExpired || allVoted;

  const handleCloseElection = async () => {
    if (!canClose) {
      setError(`No se puede cerrar la elección antes de tiempo. Aún faltan ${pending} miembro(s) por votar (${votesCast}/${totalVoters}).`);
      return;
    }
    setError(null);
    setIsClosing(true);
    try {
      const closed = await electionsApi.closeElection(election.id);
      // Load results right after closing
      try {
        const data = await electionsApi.getResults(election.id);
        const sorted = [...data.candidatos].sort((a, b) => b.votesCount - a.votesCount);
        const maxVotes = sorted[0]?.votesCount || 0;
        const isTie = Boolean(
          data.empate ||
            (maxVotes > 0 && sorted.length > 1 && sorted[0].votesCount === sorted[1].votesCount)
        );
        const empatados: ResultItem[] = isTie
          ? sorted.filter((c) => c.votesCount === maxVotes)
          : [];
        const ganador: ResultItem | null =
          !isTie && data.ganador ? { ...data.ganador, isWinner: true } : null;
        const candidatos: ResultItem[] = data.candidatos.map((c) => ({
          ...c,
          isWinner: !isTie && data.ganador?.id === c.id,
          isTied: isTie && c.votesCount === maxVotes,
        }));
        setResults({
          totalVotos: data.totalVotos,
          ganador,
          empate: isTie,
          empatados,
          candidatos,
        });
      } catch {/* ignore */}
      if (onElectionClosed) onElectionClosed(closed);
      if (onCloseElection) onCloseElection();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "No se pudo cerrar la elección";
      setError(msg);
    } finally {
      setIsClosing(false);
    }
  };

  const handleShare = () => {
    let text = "";
    if (results) {
      if (results.empate) {
        text = `Resultados de "${election.title}": Empate entre ${results.empatados.map((c) => c.name).join(" y ")} con ${results.empatados[0]?.votesCount ?? 0} votos cada uno (${results.empatados[0]?.percentage?.toFixed(1) ?? "0"}%). Total votos: ${results.totalVotos}.`;
      } else {
        text = `Resultados de "${election.title}": Ganador/a: ${results.ganador?.name ?? "Sin ganador"} con ${results.ganador?.votesCount ?? 0} votos (${results.ganador?.percentage?.toFixed(1) ?? "0"}%). Total votos: ${results.totalVotos}.`;
      }
    } else {
      text = `Elección "${election.title}" – ${votesCast} votos emitidos.`;
    }
    navigator.clipboard.writeText(text).catch(() => {});
    setShared(true);
    setTimeout(() => setShared(false), 2500);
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
          <h2 className="text-base font-bold text-[#1E1B2E]">Panel de elección</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              title="Editar elección"
              className="w-9 h-9 rounded-full bg-indigo-50 border border-indigo-100 text-[#6C5CE7] flex items-center justify-center hover:bg-indigo-100 transition-all cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleDeleteElection}
              disabled={isDeleting}
              title="Eliminar elección"
              className="w-9 h-9 rounded-full bg-rose-50 border border-rose-100 text-rose-500 flex items-center justify-center hover:bg-rose-100 transition-all cursor-pointer"
            >
              {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Status Badge */}
        <div className="mb-1">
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
        </div>

        {/* Title & Date */}
        <h1 className="text-xl font-bold text-[#1E1B2E] tracking-tight mb-0.5">
          {election.title}
        </h1>
        {election.endDate && (
          <div className="flex items-center gap-1.5 text-xs text-gray-400 font-normal mb-5">
            <Calendar className="w-3.5 h-3.5 text-gray-400" />
            <span>{isClosed ? "Cerró el" : "Cierra el"} {formatElectionDate(election.endDate)}</span>
          </div>
        )}


        {/* Participation / Turnout Card */}
        <div className="p-5 bg-white rounded-3xl border border-gray-100/90 shadow-sm mb-4">
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold text-[#1E1B2E]">{votesCast}</span>
            <span className="text-xs text-gray-400 font-normal">
              de {totalVoters > 0 ? totalVoters : "—"} miembros han votado
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-[#EEEAFF] overflow-hidden my-3">
            <div
              className="h-full bg-[#6C5CE7] rounded-full transition-all duration-500"
              style={{ width: `${percentage}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-gray-600">
              {percentage}% de participación
            </span>
            {totalVoters > 0 && (
              <span className="text-gray-400">{pending} pendientes</span>
            )}
          </div>
        </div>

        {/* Anonymity Note */}
        <div className="flex items-center gap-2 px-1 text-xs text-gray-400 font-normal mb-4">
          <EyeOff className="w-4 h-4 text-gray-400 shrink-0" />
          <span>Solo ves cuántas personas votaron, nunca por quién.</span>
        </div>

        {/* Details Grid */}
        <div className="p-4 bg-white rounded-2xl border border-gray-100/90 shadow-sm space-y-3 mb-5 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Candidatos</span>
            <span className="font-semibold text-gray-800">{candidatesCount}</span>
          </div>
          <div className="border-t border-gray-100" />
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Grupo</span>
            <span className="font-semibold text-gray-800">{groupName}</span>
          </div>
          {groupCode && (
            <>
              <div className="border-t border-gray-100" />
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Código</span>
                <span className="font-mono font-bold text-gray-700 bg-gray-50 px-2 py-0.5 rounded border border-gray-200/60">
                  {groupCode}
                </span>
              </div>
            </>
          )}
        </div>

        {/* ── Results Section (visible when closed) ── */}
        {isClosed && (
          <>
            {isLoadingResults ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-5 h-5 text-[#6C5CE7] animate-spin" />
              </div>
            ) : results ? (
              <>
                {/* Tie (Empate) Card */}
                {results.empate && (
                  <div className="p-4 bg-white rounded-3xl border-2 border-amber-300/80 shadow-sm flex items-center gap-3.5 mb-4">
                    <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 font-bold text-xl flex items-center justify-center shrink-0 border border-amber-200 shadow-xs">
                      <Scale className="w-7 h-7 text-amber-500" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1 text-xs font-semibold text-amber-600 mb-0.5">
                        <Scale className="w-3.5 h-3.5" />
                        <span>Empate</span>
                      </div>
                      <h3 className="text-base font-bold text-[#1E1B2E] leading-tight">
                        {results.empatados.map((c) => c.name).join(" y ")}
                      </h3>
                      <p className="text-xs text-gray-500 font-medium mt-0.5">
                        {results.empatados[0]?.votesCount ?? 0} votos cada uno · {results.empatados[0]?.percentage.toFixed(1) ?? "0"}%
                      </p>
                    </div>
                  </div>
                )}

                {/* Single Winner Card */}
                {!results.empate && results.ganador && (
                  <div className="p-4 bg-white rounded-3xl border-2 border-[#6C5CE7]/30 shadow-sm flex items-center gap-3.5 mb-4">
                    {results.ganador.avatarUrl ? (
                      <img
                        src={results.ganador.avatarUrl}
                        alt={results.ganador.name}
                        className="w-14 h-14 rounded-full object-cover border border-gray-100 shrink-0"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                          const fallback = e.currentTarget.parentElement?.querySelector(".panel-winner-avatar-fallback");
                          if (fallback) (fallback as HTMLElement).style.display = "flex";
                        }}
                      />
                    ) : null}
                    <div
                      className="panel-winner-avatar-fallback w-14 h-14 rounded-full bg-[#EEEAFF] text-[#6C5CE7] font-bold text-xl items-center justify-center shrink-0"
                      style={{ display: results.ganador.avatarUrl ? "none" : "flex" }}
                    >
                      {results.ganador.name.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-1 text-xs font-semibold text-[#6C5CE7] mb-0.5">
                        <Award className="w-4 h-4" />
                        <span>Ganador/a</span>
                      </div>
                      <h3 className="text-base font-bold text-[#1E1B2E] leading-tight">
                        {results.ganador.name}
                      </h3>
                      <p className="text-xs text-gray-500 font-medium mt-0.5">
                        {results.ganador.votesCount} votos · {results.ganador.percentage.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                )}

                {/* All Candidates Breakdown */}
                <div className="p-5 bg-white rounded-3xl border border-gray-100/90 shadow-sm space-y-4 mb-2">
                  <span className="text-xs font-semibold text-gray-400 block mb-1">
                    Todos los candidatos
                  </span>
                  {results.candidatos.map((item) => (
                    <div key={item.id} className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-gray-800">{item.name}</span>
                          {item.isTied && (
                            <span className="bg-amber-100 text-amber-700 text-[10px] font-bold px-1.5 py-0.2 rounded-md">
                              Empate
                            </span>
                          )}
                        </div>
                        <span className="text-gray-500 font-medium">
                          {item.votesCount} · {item.percentage.toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            item.isWinner
                              ? "bg-[#6C5CE7]"
                              : item.isTied
                              ? "bg-amber-400"
                              : "bg-gray-300"
                          }`}
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </>
        )}

        {error && (
          <p className="text-xs text-red-500 font-medium text-center bg-red-50 rounded-xl py-2 px-3 mb-4 mt-2">
            {error}
          </p>
        )}
      </div>

      {/* Bottom Actions */}
      <div className="pt-3 space-y-3">
        {/* Close Election Button — only when active */}
        {!isClosed && (
          canClose ? (
            <Button onClick={handleCloseElection} disabled={isClosing}>
              {isClosing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 inline-block animate-spin" />
                  Cerrando elección...
                </>
              ) : allVoted && !isExpired ? (
                "Cerrar elección (todos ya votaron)"
              ) : (
                "Cerrar elección"
              )}
            </Button>
          ) : (
            <div className="space-y-1.5">
              <button
                type="button"
                disabled
                className="w-full py-3.5 px-4 rounded-2xl bg-gray-100 text-gray-400 font-semibold text-sm flex items-center justify-center gap-2 cursor-not-allowed border border-gray-200/80"
              >
                <Lock className="w-4 h-4 text-gray-400" />
                Cerrar elección anticipadamente
              </button>
              <p className="text-[11px] text-gray-500 text-center font-medium leading-tight px-1">
                Solo puedes cerrar antes de tiempo si todos los integrantes del grupo ya votaron ({votesCast}/{totalVoters} han votado · {pending} pendiente{pending !== 1 ? "s" : ""}).
              </p>
            </div>
          )
        )}

        {/* Share Results — visible when closed and results loaded */}
        {isClosed && results && (
          <button
            type="button"
            onClick={handleShare}
            className="w-full border border-gray-200/90 bg-white font-medium text-sm text-gray-700 py-3.5 rounded-2xl hover:bg-gray-50 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm active:scale-[0.99]"
          >
            {shared ? (
              <>
                <Check className="w-4 h-4 text-emerald-500" />
                ¡Resultados copiados!
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-gray-500" />
                Compartir resultados
              </>
            )}
          </button>
        )}
      </div>

      {/* Edit Election Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-xl border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#1E1B2E]">Editar Elección</h3>
              <button
                type="button"
                onClick={() => { setIsEditModalOpen(false); setEditModalError(null); }}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateElection} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1">Título de la elección</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => { setEditTitle(e.target.value); setEditModalError(null); }}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none transition-colors ${
                    editModalError && editTitle.trim().length < 3 ? "border-red-400 focus:border-red-400" : "border-gray-200 focus:border-[#6C5CE7]"
                  }`}
                  placeholder="Ej: Elección de Presidente"
                />
                <p className="text-[11px] text-gray-400 mt-1 ml-1">Mínimo 3 letras</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1">Descripción <span className="font-normal text-gray-400">(opcional)</span></label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#6C5CE7] focus:outline-none h-20 resize-none"
                  placeholder="Descripción de la votación..."
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1">Fecha y hora de cierre</label>
                <input
                  type="datetime-local"
                  value={editEndDate}
                  onChange={(e) => setEditEndDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#6C5CE7] focus:outline-none"
                />
              </div>

              {editModalError && (
                <div className="flex items-center gap-2 px-3 py-2.5 bg-red-50 border border-red-200/80 rounded-xl">
                  <Scale className="w-4 h-4 text-red-500 shrink-0" />
                  <p className="text-xs text-red-600 font-medium">{editModalError}</p>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => { setIsEditModalOpen(false); setEditModalError(null); }}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingElection}
                  className="flex-1 py-2.5 rounded-xl bg-[#6C5CE7] text-white text-xs font-semibold hover:bg-[#5b4cc4] flex items-center justify-center gap-1.5"
                >
                  {isSavingElection ? <Loader2 className="w-4 h-4 animate-spin" /> : "Guardar cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
