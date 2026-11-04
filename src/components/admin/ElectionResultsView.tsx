"use client";

import React, { useState, useEffect, useRef } from "react";
import { ChevronLeft, Award, Loader2, Share2, Check, Trash2, Scale, Download, X, Image as ImageIcon } from "lucide-react";
import { electionsApi } from "@/services/api";
import { useApp } from "@/context/AppContext";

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

interface ElectionResultsData {
  titulo: string;
  totalVotos: number;
  estado: string;
  ganador: ResultItem | null;
  empate: boolean;
  empatados: ResultItem[];
  candidatos: ResultItem[];
}

interface ElectionResultsViewProps {
  electionId?: string;
  onBack: () => void;
  onShare?: () => void;
}

export function ElectionResultsView({
  electionId,
  onBack,
}: ElectionResultsViewProps) {
  const { currentRole, deleteElection } = useApp();
  const [isLoading, setIsLoading] = useState(Boolean(electionId));
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<{
    titulo: string;
    totalVotos: number;
    estado: string;
    ganador: ResultItem | null;
    empate: boolean;
    empatados: ResultItem[];
    candidatos: ResultItem[];
  } | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [shared, setShared] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [showModal, setShowModal] = useState(false);
  const captureRef = useRef<HTMLDivElement>(null);

  const handleDeleteElection = async () => {
    if (!electionId) return;
    if (confirm(`¿Estás seguro de que deseas eliminar esta elección? Esta acción borrará la elección y sus resultados permanentemente.`)) {
      try {
        setIsDeleting(true);
        await deleteElection(electionId);
        onBack();
      } catch (err: any) {
        alert(err.message || "No se pudo eliminar la elección");
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const processResults = (data: {
    titulo: string;
    totalVotos: number;
    estado: string;
    ganador: any;
    empate?: boolean;
    empatados?: any[];
    candidatos: any[];
  }) => {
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

    return {
      titulo: data.titulo,
      totalVotos: data.totalVotos,
      estado: data.estado,
      ganador,
      empate: isTie,
      empatados,
      candidatos,
    };
  };

  useEffect(() => {
    if (!electionId) { setIsLoading(false); return; }
    setIsLoading(true);
    setError(null);
    electionsApi.getResults(electionId)
      .then((data) => {
        setResults(processResults(data));
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Error al cargar resultados");
      })
      .finally(() => setIsLoading(false));
  }, [electionId]);

  const dataUrlToBlob = (dataUrl: string): Blob => {
    const parts = dataUrl.split(",");
    const mime = parts[0].match(/:(.*?);/)?.[1] || "image/png";
    const binary = atob(parts[1]);
    const array = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      array[i] = binary.charCodeAt(i);
    }
    return new Blob([array], { type: mime });
  };

  const generateCanvasResults = (res: ElectionResultsData): string => {
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 980;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    // Background
    ctx.fillStyle = "#F8F7FF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Card container
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(35, 35, 730, 910, 28);
    ctx.fill();
    ctx.strokeStyle = "#EBE8F5";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Brand header
    ctx.fillStyle = "#6C5CE7";
    ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
    ctx.fillText("VOTASEGURA", 65, 85);

    ctx.fillStyle = "#9CA3AF";
    ctx.font = "bold 12px system-ui, -apple-system, sans-serif";
    ctx.fillText("RESULTADOS OFICIALES", 560, 85);

    // Election Title
    ctx.fillStyle = "#1E1B2E";
    ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
    ctx.fillText(res.titulo.substring(0, 36), 65, 145);

    // Total Votes
    ctx.fillStyle = "#6B7280";
    ctx.font = "15px system-ui, -apple-system, sans-serif";
    ctx.fillText(`${res.totalVotos} votos registrados · Elección cerrada`, 65, 175);

    // Divider
    ctx.strokeStyle = "#F0EDFA";
    ctx.beginPath();
    ctx.moveTo(65, 200);
    ctx.lineTo(735, 200);
    ctx.stroke();

    let curY = 235;

    // Winner or Tie
    if (res.empate) {
      ctx.fillStyle = "#FFFBEB";
      ctx.beginPath();
      ctx.roundRect(65, curY, 670, 130, 20);
      ctx.fill();
      ctx.strokeStyle = "#FDE68A";
      ctx.stroke();

      ctx.fillStyle = "#D97706";
      ctx.font = "bold 16px system-ui, -apple-system, sans-serif";
      ctx.fillText("⚖️ EMPATE", 90, curY + 40);

      ctx.fillStyle = "#1E1B2E";
      ctx.font = "bold 22px system-ui, -apple-system, sans-serif";
      ctx.fillText(res.empatados.map((c: ResultItem) => c.name).join(" y ").substring(0, 40), 90, curY + 75);

      ctx.fillStyle = "#6B7280";
      ctx.font = "15px system-ui, -apple-system, sans-serif";
      ctx.fillText(`${res.empatados[0]?.votesCount ?? 0} votos cada uno (${res.empatados[0]?.percentage.toFixed(1) ?? 0}%)`, 90, curY + 105);
      curY += 160;
    } else if (res.ganador) {
      ctx.fillStyle = "#F5F3FF";
      ctx.beginPath();
      ctx.roundRect(65, curY, 670, 130, 20);
      ctx.fill();
      ctx.strokeStyle = "#DDD6FE";
      ctx.stroke();

      ctx.fillStyle = "#6C5CE7";
      ctx.font = "bold 16px system-ui, -apple-system, sans-serif";
      ctx.fillText("🏆 GANADOR/A", 90, curY + 40);

      ctx.fillStyle = "#1E1B2E";
      ctx.font = "bold 24px system-ui, -apple-system, sans-serif";
      ctx.fillText(res.ganador.name.substring(0, 38), 90, curY + 75);

      ctx.fillStyle = "#6B7280";
      ctx.font = "15px system-ui, -apple-system, sans-serif";
      ctx.fillText(`${res.ganador.votesCount} votos (${res.ganador.percentage.toFixed(1)}%)`, 90, curY + 105);
      curY += 160;
    }

    // Candidates Breakdown
    ctx.fillStyle = "#9CA3AF";
    ctx.font = "bold 13px system-ui, -apple-system, sans-serif";
    ctx.fillText("TODOS LOS CANDIDATOS", 65, curY + 20);
    curY += 45;

    res.candidatos.slice(0, 5).forEach((cand: ResultItem) => {
      ctx.fillStyle = "#1E1B2E";
      ctx.font = "bold 15px system-ui, -apple-system, sans-serif";
      ctx.fillText(cand.name.substring(0, 30), 65, curY + 18);

      ctx.fillStyle = "#4B5563";
      ctx.font = "14px system-ui, -apple-system, sans-serif";
      ctx.fillText(`${cand.votesCount} (${cand.percentage.toFixed(1)}%)`, 590, curY + 18);

      ctx.fillStyle = "#F3F4F6";
      ctx.beginPath();
      ctx.roundRect(65, curY + 28, 670, 10, 5);
      ctx.fill();

      const bWidth = Math.max(6, (cand.percentage / 100) * 670);
      ctx.fillStyle = cand.isWinner ? "#6C5CE7" : cand.isTied ? "#F59E0B" : "#D1D5DB";
      ctx.beginPath();
      ctx.roundRect(65, curY + 28, bWidth, 10, 5);
      ctx.fill();

      curY += 60;
    });

    // Footer
    ctx.fillStyle = "#9CA3AF";
    ctx.font = "12px system-ui, -apple-system, sans-serif";
    ctx.fillText("VotaSegura · Cifrado criptográfico AES-256 · " + new Date().toLocaleDateString("es-MX"), 65, 905);

    return canvas.toDataURL("image/png");
  };

  const downloadImage = (dataUrl: string, fileName: string) => {
    try {
      const blob = dataUrlToBlob(dataUrl);
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
      setShared(true);
      setTimeout(() => setShared(false), 2500);
    } catch {
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = fileName;
      a.click();
      setShared(true);
      setTimeout(() => setShared(false), 2500);
    }
  };

  const handleShare = async () => {
    if (!results) return;
    setIsCapturing(true);

    let finalDataUrl = "";
    try {
      // 1. Intentar capturar con html2canvas
      if (captureRef.current) {
        const html2canvas = (await import("html2canvas")).default;
        const canvas = await html2canvas(captureRef.current, {
          backgroundColor: "#F8F7FF",
          scale: 2,
          useCORS: true,
          allowTaint: false,
          logging: false,
          imageTimeout: 5000,
          onclone: (_doc: Document, element: HTMLElement) => {
            element.style.background = "#F8F7FF";
            // Normalizar todos los estilos problemáticos en el clon
            element.querySelectorAll<HTMLElement>("*").forEach((el) => {
              const cs = window.getComputedStyle(el);
              const bg = cs.backgroundColor;
              const color = cs.color;
              if (bg && (bg.includes("oklch") || bg.includes("lab("))) {
                el.style.backgroundColor = "transparent";
              }
              if (color && (color.includes("oklch") || color.includes("lab("))) {
                el.style.color = "#1E1B2E";
              }
            });
            // Ocultar imágenes rotas o de orígenes externos no permitidos
            element.querySelectorAll<HTMLImageElement>("img").forEach((img) => {
              if (!img.complete || img.naturalWidth === 0) {
                img.style.display = "none";
              }
            });
          },
        });
        finalDataUrl = canvas.toDataURL("image/png");
      }
    } catch (canvasErr) {
      console.warn("html2canvas falló, usando generador nativo 2D Canvas:", canvasErr);
    }

    // 2. Si html2canvas falló o no generó URL, usar generador 2D nativo (100% confiable)
    if (!finalDataUrl) {
      finalDataUrl = generateCanvasResults(results);
    }

    if (!finalDataUrl) {
      setIsCapturing(false);
      alert("No se pudo generar la imagen. Intenta de nuevo.");
      return;
    }

    setPreviewUrl(finalDataUrl);
    const blob = dataUrlToBlob(finalDataUrl);
    setPreviewBlob(blob);
    const fileName = `resultados-${results.titulo.replace(/\s+/g, "-").toLowerCase()}.png`;
    const file = new File([blob], fileName, { type: "image/png" });
    setPreviewFile(file);

    // Abrir directamente el modal para que el usuario tenga un gesto fresco de clic/toque
    setShowModal(true);
    setIsCapturing(false);
  };

  const handleDirectDownload = () => {
    if (!previewUrl || !results) return;
    const fileName = `resultados-${results.titulo.replace(/\s+/g, "-").toLowerCase()}.png`;
    downloadImage(previewUrl, fileName);
  };

  const handleModalShare = async () => {
    if (!previewUrl || !results) return;
    const fileName = `resultados-${results.titulo.replace(/\s+/g, "-").toLowerCase()}.png`;
    const shareText = results.empate
      ? `Resultados: Empate entre ${results.empatados.map((c: ResultItem) => c.name).join(" y ")}`
      : `Ganador/a: ${results.ganador?.name ?? "Sin ganador"} (${results.ganador?.percentage.toFixed(1) ?? 0}%)`;

    // En celular (iOS Safari / Android): activar la hoja de compartir del sistema
    // donde el usuario puede elegir "Guardar imagen", "Fotos", "WhatsApp", etc.
    if (previewFile && typeof navigator !== "undefined" && navigator.canShare && navigator.canShare({ files: [previewFile] })) {
      try {
        await navigator.share({
          title: `Resultados: ${results.titulo}`,
          text: shareText,
          files: [previewFile],
        });
        setShared(true);
        setTimeout(() => setShared(false), 2500);
        return;
      } catch (err: unknown) {
        const errName = err instanceof Error ? err.name : "";
        if (errName === "AbortError") {
          return; // Usuario cerró el diálogo nativo
        }
      }
    }

    // Fallback: descargar la imagen directamente
    downloadImage(previewUrl, fileName);
  };

  return (
    <div className="flex-1 flex flex-col justify-between py-2 animate-fade-in w-full">
      <div>
        <div className="flex items-center justify-between mb-4">
          <button onClick={onBack} type="button" className="w-10 h-10 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-700 shadow-sm hover:bg-gray-50 active:scale-95 transition-all cursor-pointer" aria-label="Volver">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold text-[#1E1B2E]">Resultados</h2>
          {currentRole === "administrador" ? (
            <button
              type="button"
              onClick={handleDeleteElection}
              disabled={isDeleting}
              title="Eliminar elección"
              className="w-10 h-10 rounded-full bg-rose-50 border border-rose-100 text-rose-500 flex items-center justify-center hover:bg-rose-100 transition-all cursor-pointer"
            >
              {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </button>
          ) : (
            <div className="w-10" />
          )}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 text-[#6C5CE7] animate-spin" />
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-sm text-red-500 font-medium">{error}</p>
            <button
              onClick={() => {
                if (!electionId) return;
                setIsLoading(true);
                setError(null);
                electionsApi
                  .getResults(electionId)
                  .then((data) => setResults(processResults(data)))
                  .catch((err: unknown) => {
                    setError(err instanceof Error ? err.message : "Error");
                  })
                  .finally(() => setIsLoading(false));
              }}
              className="mt-3 text-sm text-[#6C5CE7] font-medium hover:underline cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        ) : results ? (
          <div ref={captureRef} className="rounded-3xl bg-[#F8F7FF] p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#6C5CE7] tracking-widest uppercase">VotaSegura</span>
              <span className="bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full text-[10px] font-medium inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />Cerrada
              </span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#1E1B2E] tracking-tight leading-snug">{results.titulo}</h1>
              <p className="text-xs text-gray-400 font-normal mt-0.5">{results.totalVotos} votos emitidos</p>
            </div>

            {/* Tie (Empate) Card */}
            {results.empate && (
              <div className="p-4 bg-white rounded-3xl border-2 border-amber-300/80 shadow-sm flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 font-bold text-xl flex items-center justify-center shrink-0 border border-amber-200 shadow-xs">
                  <Scale className="w-7 h-7 text-amber-500" />
                </div>
                <div>
                  <div className="flex items-center gap-1 text-xs font-semibold text-amber-600 mb-0.5">
                    <Scale className="w-3.5 h-3.5" />
                    <span>Empate</span>
                  </div>
                  <h3 className="text-base font-bold text-[#1E1B2E] leading-tight">
                    {results.empatados.map((c: ResultItem) => c.name).join(" y ")}
                  </h3>
                  <p className="text-xs text-gray-500 font-medium mt-0.5">
                    {results.empatados[0]?.votesCount ?? 0} votos cada uno · {results.empatados[0]?.percentage.toFixed(1) ?? "0"}%
                  </p>
                </div>
              </div>
            )}

            {/* Single Winner Card */}
            {!results.empate && results.ganador && (
              <div className="p-4 bg-white rounded-3xl border-2 border-[#6C5CE7]/30 shadow-sm flex items-center gap-3.5">
                {results.ganador.avatarUrl ? (
                  <img
                    src={results.ganador.avatarUrl}
                    alt={results.ganador.name}
                    className="w-14 h-14 rounded-full object-cover border border-gray-100 shrink-0"
                    crossOrigin="anonymous"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                      const fallback = e.currentTarget.parentElement?.querySelector(".winner-avatar-fallback");
                      if (fallback) (fallback as HTMLElement).style.display = "flex";
                    }}
                  />
                ) : null}
                <div
                  className="winner-avatar-fallback w-14 h-14 rounded-full bg-[#EEEAFF] text-[#6C5CE7] font-bold text-xl items-center justify-center shrink-0"
                  style={{ display: results.ganador.avatarUrl ? "none" : "flex" }}
                >
                  {results.ganador.name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-1 text-xs font-semibold text-[#6C5CE7] mb-0.5">
                    <Award className="w-4 h-4" /><span>Ganador/a</span>
                  </div>
                  <h3 className="text-base font-bold text-[#1E1B2E] leading-tight">{results.ganador.name}</h3>
                  <p className="text-xs text-gray-500 font-medium mt-0.5">{results.ganador.votesCount} votos - {results.ganador.percentage.toFixed(1)}%</p>
                </div>
              </div>
            )}

            <div className="p-4 bg-white rounded-3xl border border-gray-100/90 shadow-sm space-y-3">
              <span className="text-xs font-semibold text-gray-400 block">Todos los candidatos</span>
              {results.candidatos.map((item: ResultItem) => (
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
                    <span className="text-gray-500 font-medium">{item.votesCount} - {item.percentage.toFixed(1)}%</span>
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
            <p className="text-center text-[10px] text-gray-300 font-medium pt-1">votasegura.app</p>
          </div>
        ) : (
          <div className="text-center py-16">
            <p className="text-sm text-gray-500">No se ha seleccionado ninguna eleccion.</p>
          </div>
        )}
      </div>

      {!isLoading && !error && results && (
        <div className="pt-4">
          <button
            type="button"
            onClick={handleShare}
            disabled={isCapturing}
            className="w-full bg-[#6C5CE7] hover:bg-[#5A4AD1] text-white font-semibold text-sm py-3.5 rounded-2xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md hover:shadow-lg active:scale-[0.99] disabled:opacity-60"
          >
            {isCapturing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Generando imagen para tu dispositivo...</span>
              </>
            ) : shared ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>¡Imagen lista y compartida!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-white" />
                <span>Compartir / Guardar resultados</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Modal interactivo para guardar en celular o descargar en computadora */}
      {showModal && previewUrl && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-3xl p-5 shadow-2xl border border-gray-100 flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#EEEAFF] flex items-center justify-center text-[#6C5CE7]">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#1E1B2E]">Resultados Generados</h3>
                  <p className="text-[11px] text-gray-400">Guarda en tu galería o comparte</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-all cursor-pointer"
                title="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Vista previa de la tarjeta */}
            <div className="my-3 overflow-y-auto rounded-2xl border border-gray-200/80 bg-[#F8F7FF] p-2 flex items-center justify-center max-h-[48vh]">
              <img
                src={previewUrl}
                alt="Resultados de la elección"
                className="w-full h-auto rounded-xl shadow-xs"
              />
            </div>

            {/* Instrucción visual para celulares */}
            <div className="bg-[#F5F3FF] border border-[#6C5CE7]/20 rounded-xl p-2.5 mb-3 text-center">
              <p className="text-[11px] text-[#6C5CE7] font-medium leading-relaxed">
                📱 <strong>En tu celular:</strong> Mantén presionada la imagen para <em>"Guardar en Fotos / Galería"</em> o presiona el botón morado de abajo.
              </p>
            </div>

            {/* Botones de acción directos */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleModalShare}
                className="w-full bg-[#6C5CE7] hover:bg-[#5A4AD1] text-white font-semibold text-xs py-3 rounded-2xl flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                Compartir / Guardar en Fotos
              </button>

              <button
                type="button"
                onClick={handleDirectDownload}
                className="w-full border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-xs py-2.5 rounded-2xl flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer"
              >
                <Download className="w-4 h-4 text-gray-500" />
                Descargar imagen (.png)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
