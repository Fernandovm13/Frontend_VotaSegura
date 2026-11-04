"use client";

import React, { useState } from "react";
import {
  ChevronLeft,
  X,
  Plus,
  Loader2,
  User,
  Camera,
  Check,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { electionsApi, candidatesApi } from "@/services/api";
import { Candidate } from "@/types";
import {
  sanitizeTitle,
  sanitizePersonName,
  sanitizePosition,
  sanitizeDescription,
} from "@/utils/sanitize";

interface CreateElectionViewProps {
  groupId?: string;
  onBack: () => void;
  onPublish?: (electionData: {
    title: string;
    endDate: string;
    candidates: Candidate[];
  }) => void;
}

export function CreateElectionView({
  groupId,
  onBack,
  onPublish,
}: CreateElectionViewProps) {
  // Fecha mínima = hoy (se permite hoy o días futuros, no días pasados)
  const minDateStr = (() => {
    const today = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  })();

  const getMinTimeStr = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 2);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  };

  const getDefaultTimeStr = () => {
    const d = new Date();
    d.setHours(d.getHours() + 1);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(d.getHours())}:00`;
  };

  const [title, setTitle] = useState("");
  const [dateStr, setDateStr] = useState("");
  const [timeStr, setTimeStr] = useState(getDefaultTimeStr());
  const [candidates, setCandidates] = useState<
    { name: string; position: string; description: string; avatarUrl?: string }[]
  >([]);
  // New candidate fields
  const [newCandidateName, setNewCandidateName] = useState("");
  const [newCandidatePosition, setNewCandidatePosition] = useState("");
  const [newCandidateDescription, setNewCandidateDescription] = useState("");
  const [newCandidateAvatarUrl, setNewCandidateAvatarUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isToday = dateStr === minDateStr;
  const isTimeInPast = isToday && timeStr < getMinTimeStr();

  const MAX_CANDIDATES = 10;

  const handleAddCandidate = () => {
    const cleanName = newCandidateName.trim();
    if (!cleanName) {
      setError("Escribe el nombre del candidato antes de agregarlo.");
      return;
    }
    if (cleanName.length < 2) {
      setError("El nombre del candidato debe tener al menos 2 caracteres.");
      return;
    }
    // Verificar si ya existe un candidato con el mismo nombre (sin distinguir mayúsculas)
    const isDuplicate = candidates.some(
      (c) => c.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (isDuplicate) {
      setError(`Ya existe un candidato registrado con el nombre "${cleanName}". No se permiten candidatos con el mismo nombre.`);
      return;
    }
    if (candidates.length >= MAX_CANDIDATES) {
      setError(`Solo se permiten un máximo de ${MAX_CANDIDATES} candidatos.`);
      return;
    }
    setCandidates((prev) => [
      ...prev,
      {
        name: cleanName,
        position: newCandidatePosition.trim() || "Candidato/a",
        description: newCandidateDescription.trim(),
        avatarUrl: newCandidateAvatarUrl.trim() || undefined,
      },
    ]);
    setNewCandidateName("");
    setNewCandidatePosition("");
    setNewCandidateDescription("");
    setNewCandidateAvatarUrl("");
    const fileInput = document.getElementById("avatar-upload") as HTMLInputElement;
    if (fileInput) fileInput.value = "";
    setError(null);
  };

  const handleRemoveCandidate = (index: number) => {
    setCandidates((prev) => prev.filter((_, i) => i !== index));
    if (error) setError(null);
  };

  // Can submit: min 2 candidates (counting any pending typed name as +1)
  const effectiveCount = candidates.length + (newCandidateName.trim() ? 1 : 0);
  const reachedMax = candidates.length >= MAX_CANDIDATES;
  const isTitleValid = title.trim().length >= 3;
  const hasMinCandidates = effectiveCount >= 2;
  const hasValidDate = dateStr.trim().length > 0 && dateStr >= minDateStr && !isTimeInPast;

  const handleDateChange = (newDate: string) => {
    setDateStr(newDate);
    if (error && error.includes("fecha")) setError(null);
    if (newDate === minDateStr) {
      const minT = getMinTimeStr();
      if (timeStr < minT) {
        setTimeStr(getDefaultTimeStr());
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setError("Por favor escribe el nombre de la elección (mínimo 3 caracteres).");
      return;
    }
    if (title.trim().length < 3) {
      setError(`El nombre de la elección debe tener al menos 3 caracteres (actualmente tiene ${title.trim().length}).`);
      return;
    }

    // Auto-add any candidate currently typed but not yet pressed Agregar
    let finalCandidates = candidates;
    if (newCandidateName.trim()) {
      const cleanPendingName = newCandidateName.trim();
      const isDuplicate = candidates.some(
        (c) => c.name.trim().toLowerCase() === cleanPendingName.toLowerCase()
      );
      if (isDuplicate) {
        setError(`Ya existe un candidato registrado con el nombre "${cleanPendingName}". No se permiten candidatos con el mismo nombre.`);
        return;
      }
      const pending = {
        name: cleanPendingName,
        position: newCandidatePosition.trim() || "Candidato/a",
        description: newCandidateDescription.trim(),
        avatarUrl: newCandidateAvatarUrl.trim() || undefined,
      };
      finalCandidates = [...candidates, pending];
      setCandidates(finalCandidates);
      setNewCandidateName("");
      setNewCandidatePosition("");
      setNewCandidateDescription("");
      setNewCandidateAvatarUrl("");
    }

    // Verificar que no haya nombres repetidos en la lista final
    const lowerNames = finalCandidates.map((c) => c.name.trim().toLowerCase());
    if (new Set(lowerNames).size !== lowerNames.length) {
      setError("No se permiten candidatos con el mismo nombre en la misma elección.");
      return;
    }

    if (finalCandidates.length < 2) {
      setError(`Debes agregar al menos 2 candidatos para poder iniciar una votación (actualmente tienes ${finalCandidates.length}).`);
      return;
    }
    if (finalCandidates.length > MAX_CANDIDATES) {
      setError(`Solo se permiten un máximo de ${MAX_CANDIDATES} candidatos.`);
      return;
    }
    if (!dateStr.trim()) {
      setError("Por favor selecciona una fecha de cierre para la votación.");
      return;
    }
    if (dateStr < minDateStr) {
      setError("No se puede seleccionar una fecha anterior a hoy.");
      return;
    }
    if (isTimeInPast) {
      setError("La hora de cierre debe ser posterior a la hora actual.");
      return;
    }
    if (!groupId) {
      setError("No se ha seleccionado ningún grupo.");
      return;
    }

    // Build ISO datetime strings in Mexico City offset (UTC-6)
    // dateStr expected as DD/MM/YYYY or YYYY-MM-DD
    let fechaFin: string;
    if (dateStr.includes("/")) {
      const parts = dateStr.split("/");
      const [day, month, year] = parts;
      fechaFin = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T${timeStr}:00`;
    } else {
      fechaFin = `${dateStr}T${timeStr}:00`;
    }

    const now = new Date();
    const finDate = new Date(fechaFin);
    if (finDate <= now) {
      setError("La hora de cierre debe ser posterior a la hora actual.");
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const pad = (n: number) => String(n).padStart(2, "0");
      const fechaInicio = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:00`;

      // 1. Create the election with candidates in a single atomic request
      const election = await electionsApi.createElection({
        groupId,
        title: title.trim(),
        fechaInicio,
        fechaFin,
        candidates: finalCandidates.map((c) => ({
          name: c.name,
          position: c.position,
          description: c.description || "",
          avatarUrl: c.avatarUrl,
        })),
      });

      if (onPublish) {
        onPublish({
          title: election.title,
          endDate: fechaFin,
          candidates: election.candidates || [],
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al crear la elección";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full flex flex-col py-2 pb-32 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <button
          onClick={onBack}
          type="button"
          className="w-10 h-10 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-700 shadow-sm hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
          aria-label="Volver"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-base font-bold text-[#1E1B2E]">Nueva elección</h2>
        <div className="w-10" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Election Title Input */}
        <Input
          label="Nombre de la elección *"
          value={title}
          onChange={(e) => {
            setTitle(sanitizeTitle(e.target.value));
            if (error) setError(null);
          }}
          placeholder="Ej. Elección del Consejo Estudiantil"
          helperText={
            title.length > 0 && title.trim().length < 3
              ? `⚠️ Falta información: debe tener al menos 3 caracteres (llevas ${title.trim().length})`
              : "Escribe un nombre claro para la elección (mínimo 3 caracteres)"
          }
          errorText={title.length > 0 && title.trim().length < 3 ? "Mínimo 3 caracteres requeridos" : undefined}
          isValid={isTitleValid}
        />

        {/* End Date & Time Row */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-gray-500">
              Fecha y hora de cierre *
            </label>
            <span className="text-[11px] text-gray-400">
              (Cuándo finalizan las votaciones)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-white border border-gray-200 rounded-2xl py-3 px-3.5 flex items-center justify-between">
              <input
                type="date"
                value={dateStr}
                min={minDateStr}
                onChange={(e) => handleDateChange(e.target.value)}
                className="w-full text-sm font-medium text-gray-800 focus:outline-none bg-transparent"
                required
              />
            </div>

            <div className={`w-32 bg-white border rounded-2xl py-3 px-3.5 flex items-center justify-between transition-colors ${
              isTimeInPast ? "border-rose-400 ring-1 ring-rose-400" : "border-gray-200"
            }`}>
              <input
                type="time"
                value={timeStr}
                min={isToday ? getMinTimeStr() : undefined}
                onChange={(e) => {
                  const val = e.target.value;
                  setTimeStr(val);
                  if (isToday && val < getMinTimeStr()) {
                    setError("La hora de cierre debe ser posterior a la hora actual.");
                  } else {
                    if (error && (error.includes("hora") || error.includes("cierre"))) {
                      setError(null);
                    }
                  }
                }}
                className="w-full text-sm font-medium text-gray-800 focus:outline-none bg-transparent"
              />
            </div>
          </div>
          {isTimeInPast && (
            <p className="text-xs text-rose-500 font-medium mt-1.5 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              La hora seleccionada ya pasó. Debe ser posterior a la actual ({getMinTimeStr()}).
            </p>
          )}
        </div>

          {/* Candidates Section */}
          <div className="pt-1">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-500">
                Candidatos
              </label>
              <span className={`text-xs font-semibold ${
                reachedMax ? "text-amber-500" : candidates.length < 2 ? "text-gray-400" : "text-emerald-600"
              }`}>
                {candidates.length}/{MAX_CANDIDATES}
                {candidates.length < 2 && " (mín. 2)"}
                {reachedMax && " · límite alcanzado"}
              </span>
            </div>

            {/* Added Candidates List — fluye de forma natural con el resto de la vista sin atrapar el scroll */}
            {candidates.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
                {candidates.map((candidate, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-white rounded-2xl border border-gray-100/90 shadow-sm flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      {candidate.avatarUrl ? (
                        <img
                          src={candidate.avatarUrl}
                          alt={candidate.name}
                          className="w-9 h-9 rounded-full object-cover shrink-0 border border-gray-100"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                            const fallback = e.currentTarget.parentElement?.querySelector(".candidate-avatar-fallback");
                            if (fallback) (fallback as HTMLElement).style.display = "flex";
                          }}
                        />
                      ) : null}
                      <div
                        className="candidate-avatar-fallback w-9 h-9 rounded-full bg-[#EEEAFF] flex items-center justify-center text-[#6C5CE7] shrink-0"
                        style={{ display: candidate.avatarUrl ? "none" : "flex" }}
                      >
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-[#1E1B2E] block">
                          {candidate.name}
                        </span>
                        <span className="text-xs text-gray-400">
                          {candidate.position}
                          {candidate.description && ` · ${candidate.description}`}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveCandidate(idx)}
                      className="w-7 h-7 rounded-full text-gray-400 hover:text-red-500 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add Candidate Form — oculto si se alcanzó el límite */}
            <div className={`bg-white rounded-3xl border border-dashed p-3 space-y-2 transition-opacity ${
              reachedMax ? "border-amber-200 opacity-50 pointer-events-none" : "border-gray-200"
            }`}>
              {/* Row 1: Avatar + Name */}
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  accept="image/*"
                  id="avatar-upload"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      try {
                        setIsUploading(true);
                        const res = await candidatesApi.uploadCandidateAvatar(file);
                        setNewCandidateAvatarUrl(res.avatarUrl);
                      } catch (err: unknown) {
                        const msg = err instanceof Error ? err.message : "Error al subir imagen";
                        setError(msg);
                      } finally {
                        setIsUploading(false);
                      }
                    }
                  }}
                />
                <label
                  htmlFor="avatar-upload"
                  className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-50 shrink-0 overflow-hidden relative"
                  title="Subir foto"
                >
                  {isUploading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#6C5CE7]" />
                  ) : newCandidateAvatarUrl ? (
                    <img
                      src={newCandidateAvatarUrl}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      onError={() => setNewCandidateAvatarUrl("")}
                    />
                  ) : (
                    <Camera className="w-4 h-4" strokeWidth={1.5} />
                  )}
                </label>

                <input
                  type="text"
                  value={newCandidateName}
                  onChange={(e) => setNewCandidateName(sanitizePersonName(e.target.value))}
                  placeholder="Nombre del candidato *"
                  className="flex-1 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none bg-transparent min-w-0"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCandidate();
                    }
                  }}
                />
              </div>

              {/* Row 2: Position */}
              <input
                type="text"
                value={newCandidatePosition}
                onChange={(e) => setNewCandidatePosition(sanitizePosition(e.target.value))}
                placeholder="Cargo o puesto (ej. Secretario)"
                className="w-full text-sm text-gray-600 placeholder:text-gray-400 focus:outline-none bg-gray-50 rounded-xl px-3 py-2"
              />

              {/* Row 3: Description */}
              <textarea
                value={newCandidateDescription}
                onChange={(e) => setNewCandidateDescription(sanitizeDescription(e.target.value))}
                placeholder="Descripción breve del candidato (opcional)"
                rows={2}
                className="w-full text-sm text-gray-600 placeholder:text-gray-400 focus:outline-none bg-gray-50 rounded-xl px-3 py-2 resize-none"
              />

              {/* Add Button */}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddCandidate}
                  disabled={!newCandidateName.trim() || isUploading || reachedMax}
                  className="bg-[#6C5CE7]/10 text-[#6C5CE7] px-4 py-2 rounded-2xl text-xs font-semibold hover:bg-[#6C5CE7]/20 transition-all cursor-pointer disabled:opacity-40 flex items-center gap-1.5"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Subiendo...
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      Agregar candidato
                    </>
                  )}
                </button>
              </div>
            </div>

            {candidates.length < 2 && (
              <p className="text-xs text-gray-500 mt-2 pl-1">Agrega al menos 2 candidatos.</p>
            )}
            {reachedMax && (
              <p className="text-xs text-amber-600 mt-2 pl-1 font-medium">Límite máximo de {MAX_CANDIDATES} candidatos alcanzado.</p>
            )}
          </div>

          {/* Checklist de requisitos para que el usuario siempre sepa qué falta */}
          <div className="bg-[#F8F7FF] border border-[#6C5CE7]/15 rounded-2xl p-3 space-y-1.5">
            <span className="text-[11px] font-semibold text-gray-500 block">Requisitos para publicar:</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-xs">
              <div className={`flex items-center gap-1.5 ${isTitleValid ? "text-emerald-600 font-medium" : "text-gray-400"}`}>
                <Check className={`w-3.5 h-3.5 shrink-0 ${isTitleValid ? "text-emerald-600" : "text-gray-300"}`} />
                <span>Título (mín. 3 letras)</span>
              </div>
              <div className={`flex items-center gap-1.5 ${hasMinCandidates ? "text-emerald-600 font-medium" : "text-gray-400"}`}>
                <Check className={`w-3.5 h-3.5 shrink-0 ${hasMinCandidates ? "text-emerald-600" : "text-gray-300"}`} />
                <span>Mín. 2 candidatos ({effectiveCount}/2)</span>
              </div>
              <div className={`flex items-center gap-1.5 ${hasValidDate ? "text-emerald-600 font-medium" : "text-gray-400"}`}>
                <Check className={`w-3.5 h-3.5 shrink-0 ${hasValidDate ? "text-emerald-600" : "text-gray-300"}`} />
                <span>Fecha de cierre válida</span>
              </div>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 text-red-600 rounded-2xl text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-2 pb-6">
            <Button type="submit" disabled={isLoading || isTimeInPast}>
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 inline-block animate-spin" />
                  Publicando elección...
                </>
              ) : (
                "Publicar elección"
              )}
            </Button>
          </div>
        </form>
    </div>
  );
}
