/**
 * VotaSegura - Spring Boot REST API Integration Client
 * Base URL defaults to Spring Boot backend at http://localhost:8080/api/v1
 */

import { User, Group, Election, Candidate, UserRole } from "@/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

// Helper to get auth token
const getToken = (): string | null =>
  typeof window !== "undefined" ? localStorage.getItem("vs_jwt_token") : null;

// Helper to get auth headers (JSON)
const getAuthHeaders = (): HeadersInit => {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// Helper to get auth headers (no Content-Type, for FormData)
const getAuthHeadersMultipart = (): HeadersInit => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Helper to normalize image URLs for Cloudflare tunnels or localhost
export function resolveImageUrl(url?: string | null): string | undefined {
  if (!url || typeof url !== "string") return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return trimmed;

  const apiBase = API_BASE_URL.replace(/\/+$/, "");
  let apiOrigin = apiBase;
  try {
    const parsed = new URL(apiBase);
    apiOrigin = parsed.origin;
  } catch {
    // fallback
  }

  // Replace localhost:8080 or 127.0.0.1:8080 with current API base
  if (trimmed.includes("localhost:8080") || trimmed.includes("127.0.0.1:8080")) {
    const afterLocal = trimmed.replace(/^https?:\/\/(localhost|127\.0\.0\.1):8080/, "");
    if (afterLocal.startsWith("/api/v1")) {
      return `${apiOrigin}${afterLocal}`;
    }
    return `${apiBase}${afterLocal.startsWith("/") ? "" : "/"}${afterLocal}`;
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  if (trimmed.startsWith("/api/v1/")) {
    return `${apiOrigin}${trimmed}`;
  }
  if (trimmed.startsWith("/archivos/")) {
    return `${apiBase}${trimmed}`;
  }
  return `${apiBase}/${trimmed.replace(/^\/+/, "")}`;
}

// Generic response handler: unwarps ApiResponse<T> or parses RFC 7807 ProblemDetail on error
async function handleResponse<T>(res: Response): Promise<T> {
  if (res.ok) {
    if (res.status === 204) return undefined as unknown as T;
    const json = await res.json();
    if (json && typeof json === "object" && "data" in json && json.success !== undefined) {
      return json.data as T;
    }
    return json as T;
  }

  let message = `Error ${res.status}`;
  try {
    const body = await res.json();
    message = body.detail || body.message || body.title || body.error || message;
  } catch {
    // ignore parse errors
  }

  // 429 Rate Limiting
  if (res.status === 429) {
    throw new Error(message && message !== "Error 429" ? message : "Has realizado demasiadas solicitudes en poco tiempo. Por seguridad, por favor espera un momento antes de reintentar.");
  }

  // Check for disabled user message in any response
  const lowerMsg = message.toLowerCase();
  if (lowerMsg.includes("user is disabled") || lowerMsg.includes("disabled") || lowerMsg.includes("desactivad")) {
    throw new Error("Tu cuenta ha sido desactivada.");
  }

  const isAuthEndpoint = res.url && (res.url.includes("/auth/login") || res.url.includes("/auth/otp") || res.url.includes("/usuarios"));

  // 401 / 403 en endpoints protegidos = token expirado o inválido -> limpiar sesión y re-login
  if ((res.status === 401 || res.status === 403) && !isAuthEndpoint) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("vs_jwt_token");
      window.location.href = "/";
    }
    throw new Error("Sesión expirada. Por favor, vuelve a iniciar sesión.");
  }

  throw new Error(message);
}

// ─────────────────────────────────────────────
// Auth API
// ─────────────────────────────────────────────
export const authApi = {
  login: async (
    email: string,
    password: string
  ): Promise<{ token: string; user: User }> => {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo: email.trim(), password }),
    });
    const data = await handleResponse<{
      accessToken: string;
      refreshToken: string;
      usuario: { id: string; nombre: string; correo: string; rol: string };
    }>(res);

    return {
      token: data.accessToken,
      user: {
        id: data.usuario.id,
        name: data.usuario.nombre,
        email: data.usuario.correo,
        role: data.usuario.rol?.toLowerCase() === "administrador" ? "administrador" : "votante",
        biometricEnabled: false,
        avatarUrl: resolveImageUrl((data.usuario as any)?.avatarUrl),
      },
    };
  },

  register: async (
    name: string,
    email: string,
    password: string,
    rol: "VOTANTE" | "ADMINISTRADOR" = "VOTANTE"
  ): Promise<{ message: string; email: string }> => {
    const res = await fetch(`${API_BASE_URL}/usuarios`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre: name.trim(),
        correo: email.trim(),
        password,
        rol,
      }),
    });
    const data = await handleResponse<{
      id: string;
      nombre: string;
      correo: string;
      rol?: string;
    }>(res);

    return {
      message: "Usuario registrado con éxito",
      email: data.correo,
    };
  },

  // Request OTP from server: returns the otpId to be used in verifyOtp
  requestOtp: async (
    email: string,
    proposito: "verificacion_cuenta" | "segundo_factor" | "confirmacion_voto" | "recuperacion_password" = "verificacion_cuenta"
  ): Promise<{ otpId: string; mensaje: string; expiraEn: number }> => {
    const res = await fetch(`${API_BASE_URL}/auth/otp/solicitar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo: email.trim(), canal: "correo", proposito }),
    });
    const data = await handleResponse<{ otpId: string; mensaje: string; canal: string; expiraEn: number }>(res);
    return { otpId: data.otpId, mensaje: data.mensaje, expiraEn: data.expiraEn };
  },

  verifyOtp: async (
    otpId: string,
    code: string
  ): Promise<{ success: boolean; message: string; verificationToken?: string }> => {
    const res = await fetch(`${API_BASE_URL}/auth/otp/verificar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ otpId: otpId.trim(), codigo: code.trim() }),
    });
    const data = await handleResponse<{ verificado: boolean; verificationToken?: string; expiraEn?: number }>(res);
    return { success: data.verificado, message: "Código verificado", verificationToken: data.verificationToken };
  },

  requestPasswordReset: async (
    email: string
  ): Promise<{ success: boolean; message: string }> => {
    const res = await fetch(`${API_BASE_URL}/auth/password/recuperar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo: email.trim() }),
    });
    const data = await handleResponse<{ mensaje?: string }>(res);
    return {
      success: true,
      message: data?.mensaje || "Se enviaron las instrucciones a tu correo",
    };
  },

  resetPassword: async (
    resetTokenOrEmail: string,
    newPasswordOrCode: string,
    maybeNewPassword?: string
  ): Promise<{ success: boolean; message: string }> => {
    const resetToken = maybeNewPassword ? newPasswordOrCode : resetTokenOrEmail;
    const nuevaPassword = maybeNewPassword || newPasswordOrCode;
    const res = await fetch(`${API_BASE_URL}/auth/password/restablecer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resetToken, nuevaPassword }),
    });
    const data = await handleResponse<{ mensaje?: string }>(res);
    return {
      success: true,
      message: data?.mensaje || "Contraseña actualizada exitosamente",
    };
  },

  getMe: async (): Promise<User> => {
    const res = await fetch(`${API_BASE_URL}/usuarios/perfil`, {
      headers: getAuthHeaders(),
    });
    const data = await handleResponse<{
      id: string;
      nombre: string;
      correo: string;
      rol?: string;
      biometriaRegistrada: boolean;
    }>(res);

    return {
      id: data.id,
      name: data.nombre,
      email: data.correo,
      role: data.rol?.toLowerCase() === "administrador" ? "administrador" : "votante",
      biometricEnabled: data.biometriaRegistrada ?? false,
      avatarUrl: resolveImageUrl((data as any).avatarUrl),
    };
  },

  updateProfile: async (name: string, phone?: string, avatarUrl?: string) => {
    const res = await fetch(`${API_BASE_URL}/usuarios/perfil`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify({ nombreCompleto: name.trim(), telefono: phone, avatarUrl }),
    });
    return handleResponse(res);
  },

  deactivateAccount: async () => {
    const res = await fetch(`${API_BASE_URL}/usuarios/perfil`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },

  /** Obtener historial de votos del usuario autenticado (desde BD) */
  getUserVoteHistory: async (): Promise<
    Array<{
      eleccionId: string;
      eleccionTitulo: string;
      grupoNombre: string;
      grupoId: string;
      codigoRecibo: string;
      emitidoEn: string;
    }>
  > => {
    const res = await fetch(`${API_BASE_URL}/usuarios/historial-votos`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },
};

// ─────────────────────────────────────────────
// Biometrics API
// ─────────────────────────────────────────────
export const biometricApi = {
  requestLoginChallenge: async (email: string) => {
    const res = await fetch(`${API_BASE_URL}/biometria/login/desafio`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo: email }),
    });
    return handleResponse(res);
  },

  validateLogin: async (payload: {
    credentialId: string;
    challenge: string;
    firma: string;
    authenticatorData: string;
    clientDataJSON: string;
  }) => {
    const res = await fetch(`${API_BASE_URL}/biometria/login/validar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },
};

// ─────────────────────────────────────────────
// Groups API
// ─────────────────────────────────────────────
export const groupsApi = {
  getMyGroups: async (): Promise<Group[]> => {
    const res = await fetch(`${API_BASE_URL}/grupos`, {
      headers: getAuthHeaders(),
    });
    const data = await handleResponse<
      Array<{
        id: string;
        name: string;
        code: string;
        description?: string;
        role?: string;
        electionsCount?: number;
        membersCount?: number;
      }>
    >(res);

    return data.map((g) => ({
      id: g.id,
      name: g.name,
      code: g.code,
      description: g.description,
      role: (g.role?.toLowerCase() === "administrador"
        ? "administrador"
        : "votante") as UserRole,
      electionsCount: Number(g.electionsCount || 0),
      membersCount: Number(g.membersCount || 0),
    }));
  },

  joinGroup: async (code: string): Promise<Group> => {
    const res = await fetch(`${API_BASE_URL}/grupos/unirse`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ codigo: code.trim().toUpperCase() }),
    });
    const g = await handleResponse<{
      id: string;
      name: string;
      code: string;
      description?: string;
      role?: string;
      electionsCount?: number;
      membersCount?: number;
    }>(res);

    return {
      id: g.id,
      name: g.name,
      code: g.code,
      description: g.description,
      role: (g.role?.toLowerCase() === "administrador"
        ? "administrador"
        : "votante") as UserRole,
      electionsCount: Number(g.electionsCount || 0),
      membersCount: Number(g.membersCount || 0),
    };
  },

  createGroup: async (name: string, description = ""): Promise<Group> => {
    const res = await fetch(`${API_BASE_URL}/grupos`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ nombre: name.trim(), descripcion: description }),
    });
    const g = await handleResponse<{
      id: string;
      name: string;
      code: string;
      description?: string;
      role?: string;
      electionsCount?: number;
      membersCount?: number;
    }>(res);

    return {
      id: g.id,
      name: g.name,
      code: g.code,
      description: g.description,
      role: (g.role?.toLowerCase() === "administrador"
        ? "administrador"
        : "votante") as UserRole,
      electionsCount: Number(g.electionsCount || 0),
      membersCount: Number(g.membersCount || 1),
    };
  },

  getGroup: async (groupId: string): Promise<Group> => {
    const res = await fetch(`${API_BASE_URL}/grupos/${groupId}`, {
      headers: getAuthHeaders(),
    });
    const g = await handleResponse<{
      id: string;
      name: string;
      code: string;
      description?: string;
      role?: string;
      electionsCount?: number;
      membersCount?: number;
    }>(res);

    return {
      id: g.id,
      name: g.name,
      code: g.code,
      description: g.description,
      role: (g.role?.toLowerCase() === "administrador"
        ? "administrador"
        : "votante") as UserRole,
      electionsCount: Number(g.electionsCount || 0),
      membersCount: Number(g.membersCount || 0),
    };
  },

  updateGroup: async (groupId: string, name: string, description = ""): Promise<Group> => {
    const res = await fetch(`${API_BASE_URL}/grupos/${groupId}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify({ nombre: name.trim(), descripcion: description }),
    });
    const g = await handleResponse<any>(res);
    return {
      id: g.id,
      name: g.name,
      code: g.code,
      description: g.description,
      role: (g.role?.toLowerCase() === "administrador" ? "administrador" : "votante") as UserRole,
      electionsCount: Number(g.electionsCount || 0),
    };
  },

  deleteGroup: async (groupId: string): Promise<void> => {
    const res = await fetch(`${API_BASE_URL}/grupos/${groupId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    await handleResponse(res);
  },

  removeMember: async (groupId: string, userId: string): Promise<void> => {
    const res = await fetch(`${API_BASE_URL}/grupos/${groupId}/miembros/${userId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    await handleResponse(res);
  },
};

// ─────────────────────────────────────────────
// Elections API
// ─────────────────────────────────────────────
export const electionsApi = {
  getGroupElections: async (groupId: string): Promise<Election[]> => {
    const res = await fetch(`${API_BASE_URL}/grupos/${groupId}/elecciones`, {
      headers: getAuthHeaders(),
    });
    const list = await handleResponse<
      Array<{
        id: string;
        groupId: string;
        groupName: string;
        title: string;
        description?: string;
        status: string;
        hasVoted: boolean;
        totalVoters: number;
        votesCast: number;
        endDate?: string;
        candidates?: Array<{
          id: string;
          name: string;
          position: string;
          description?: string;
          avatarUrl?: string;
          votesCount?: number;
        }>;
      }>
    >(res);

    return list.map((e) => ({
      id: e.id,
      groupId: e.groupId,
      groupName: e.groupName,
      title: e.title,
      description: e.description || "",
      status: e.status as "activa" | "cerrada" | "borrador" | "programada",
      hasVoted: Boolean(e.hasVoted),
      totalVoters: Number(e.totalVoters || 0),
      votesCast: Number(e.votesCast || 0),
      endDate: e.endDate,
      candidates: (e.candidates || []).map((c) => ({
        id: c.id,
        name: c.name,
        position: c.position,
        description: c.description,
        avatarUrl: resolveImageUrl(c.avatarUrl),
        votesCount: c.votesCount,
      })),
    }));
  },

  getElection: async (electionId: string): Promise<Election> => {
    const res = await fetch(`${API_BASE_URL}/elecciones/${electionId}`, {
      headers: getAuthHeaders(),
    });
    const e = await handleResponse<{
      id: string;
      groupId: string;
      groupName: string;
      title: string;
      description?: string;
      status: string;
      hasVoted: boolean;
      totalVoters: number;
      votesCast: number;
      endDate?: string;
      candidates?: Array<{
        id: string;
        name: string;
        position: string;
        description?: string;
        avatarUrl?: string;
        votesCount?: number;
      }>;
    }>(res);

    return {
      id: e.id,
      groupId: e.groupId,
      groupName: e.groupName,
      title: e.title,
      description: e.description || "",
      status: e.status as "activa" | "cerrada" | "borrador" | "programada",
      hasVoted: Boolean(e.hasVoted),
      totalVoters: Number(e.totalVoters || 0),
      votesCast: Number(e.votesCast || 0),
      endDate: e.endDate,
      candidates: (e.candidates || []).map((c) => ({
        id: c.id,
        name: c.name,
        position: c.position,
        description: c.description,
        avatarUrl: resolveImageUrl(c.avatarUrl),
        votesCount: c.votesCount,
      })),
    };
  },

  createElection: async (payload: {
    groupId: string;
    title: string;
    description?: string;
    fechaInicio: string;
    fechaFin: string;
    candidates?: Array<{
      name: string;
      position?: string;
      description?: string;
      avatarUrl?: string;
    }>;
  }): Promise<Election> => {
    const body = {
      titulo: payload.title.trim(),
      descripcion: payload.description || "",
      fechaInicio: payload.fechaInicio,
      fechaFin: payload.fechaFin,
      candidatos: (payload.candidates || []).map((c) => ({
        nombre: c.name,
        puesto: c.position || "Candidato/a",
        descripcion: c.description || "",
        avatarUrl: c.avatarUrl || "",
      })),
    };

    const res = await fetch(
      `${API_BASE_URL}/grupos/${payload.groupId}/elecciones`,
      {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(body),
      }
    );
    const e = await handleResponse<any>(res);

    return {
      id: e.id,
      groupId: e.groupId,
      groupName: e.groupName,
      title: e.title,
      description: e.description || "",
      status: e.status as "activa" | "cerrada" | "borrador" | "programada",
      hasVoted: Boolean(e.hasVoted),
      totalVoters: Number(e.totalVoters || 0),
      votesCast: Number(e.votesCast || 0),
      endDate: e.endDate,
      candidates: (e.candidates || []).map((c: any) => ({
        id: c.id,
        name: c.name,
        position: c.position,
        description: c.description,
        avatarUrl: resolveImageUrl(c.avatarUrl),
        votesCount: c.votesCount,
      })),
    };
  },

  closeElection: async (electionId: string): Promise<Election> => {
    const res = await fetch(`${API_BASE_URL}/elecciones/${electionId}/estado`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ estado: "cerrada" }),
    });
    const e = await handleResponse<any>(res);
    return {
      id: e.id,
      groupId: e.groupId,
      groupName: e.groupName,
      title: e.title,
      description: e.description || "",
      status: e.status as "activa" | "cerrada" | "borrador" | "programada",
      hasVoted: Boolean(e.hasVoted),
      totalVoters: Number(e.totalVoters || 0),
      votesCast: Number(e.votesCast || 0),
      endDate: e.endDate,
      candidates: (e.candidates || []).map((c: any) => ({
        id: c.id,
        name: c.name,
        position: c.position,
        description: c.description,
        avatarUrl: resolveImageUrl(c.avatarUrl),
        votesCount: c.votesCount,
      })),
    };
  },

  castVote: async (
    electionId: string,
    candidateId: string
  ): Promise<{ receiptCode: string; status: string }> => {
    const res = await fetch(`${API_BASE_URL}/elecciones/${electionId}/votos`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ candidatoId: candidateId }),
    });
    const data = await handleResponse<{
      receiptCode: string;
      status: string;
      electionTitle?: string;
      groupName?: string;
    }>(res);
    return {
      receiptCode: data.receiptCode,
      status: data.status,
    };
  },

  getResults: async (
    electionId: string
  ): Promise<{
    eleccionId: string;
    titulo: string;
    grupoNombre: string;
    estado: string;
    totalVotos: number;
    ganador: {
      id: string;
      name: string;
      position: string;
      description?: string;
      avatarUrl?: string;
      votesCount: number;
      percentage: number;
    } | null;
    empate?: boolean;
    empatados?: {
      id: string;
      name: string;
      position: string;
      description?: string;
      avatarUrl?: string;
      votesCount: number;
      percentage: number;
    }[];
    candidatos: {
      id: string;
      name: string;
      position: string;
      description?: string;
      avatarUrl?: string;
      votesCount: number;
      percentage: number;
    }[];
  }> => {
    const res = await fetch(
      `${API_BASE_URL}/elecciones/${electionId}/resultados`,
      { headers: getAuthHeaders() }
    );
    const data = await handleResponse<any>(res);
    return {
      ...data,
      ganador: data.ganador
        ? {
            ...data.ganador,
            avatarUrl: resolveImageUrl(data.ganador.avatarUrl),
          }
        : null,
      empatados: (data.empatados || []).map((c: any) => ({
        ...c,
        avatarUrl: resolveImageUrl(c.avatarUrl),
      })),
      candidatos: (data.candidatos || []).map((c: any) => ({
        ...c,
        avatarUrl: resolveImageUrl(c.avatarUrl),
      })),
    };
  },

  updateElection: async (
    electionId: string,
    payload: { title: string; description?: string; fechaFin?: string }
  ): Promise<Election> => {
    const res = await fetch(`${API_BASE_URL}/elecciones/${electionId}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify({
        titulo: payload.title,
        descripcion: payload.description || "",
        fechaFin: payload.fechaFin || "",
      }),
    });
    const e = await handleResponse<any>(res);
    return {
      id: e.id,
      groupId: e.groupId,
      groupName: e.groupName,
      title: e.title,
      description: e.description || "",
      status: e.status,
      hasVoted: Boolean(e.hasVoted),
      totalVoters: Number(e.totalVoters || 0),
      votesCast: Number(e.votesCast || 0),
      endDate: e.endDate,
      candidates: (e.candidates || []).map((c: any) => ({
        id: c.id,
        name: c.name,
        position: c.position,
        description: c.description,
        avatarUrl: resolveImageUrl(c.avatarUrl),
        votesCount: c.votesCount,
      })),
    };
  },

  deleteElection: async (electionId: string): Promise<void> => {
    const res = await fetch(`${API_BASE_URL}/elecciones/${electionId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    await handleResponse(res);
  },
};

// ─────────────────────────────────────────────
// Candidates API
// ─────────────────────────────────────────────
export const candidatesApi = {
  addCandidate: async (
    electionId: string,
    payload: {
      name: string;
      position: string;
      description?: string;
      avatarUrl?: string;
    }
  ): Promise<Candidate> => {
    const res = await fetch(
      `${API_BASE_URL}/elecciones/${electionId}/candidatos`,
      {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          nombre: payload.name.trim(),
          puesto: payload.position.trim(),
          descripcion: payload.description || "",
          avatarUrl: payload.avatarUrl || "",
        }),
      }
    );
    const c = await handleResponse<any>(res);
    return {
      id: c.id,
      name: c.name,
      position: c.position,
      description: c.description,
      avatarUrl: resolveImageUrl(c.avatarUrl),
      votesCount: c.votesCount,
    };
  },

  deleteCandidate: async (electionId: string, candidateId: string): Promise<void> => {
    const res = await fetch(`${API_BASE_URL}/elecciones/${electionId}/candidatos/${candidateId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    await handleResponse(res);
  },

  uploadCandidateAvatar: async (
    file: File
  ): Promise<{ avatarUrl: string }> => {
    const form = new FormData();
    form.append("archivo", file);
    const res = await fetch(`${API_BASE_URL}/archivos/subir`, {
      method: "POST",
      headers: getAuthHeadersMultipart(),
      body: form,
    });
    const data = await handleResponse<{ url: string }>(res);
    return { avatarUrl: resolveImageUrl(data.url) || data.url };
  },
};
