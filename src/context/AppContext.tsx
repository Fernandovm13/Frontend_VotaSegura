"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { User, Group, Election, Candidate, UserRole } from "@/types";
import { saveAccountInfo, clearSavedAccount } from "@/services/sessionService";
import { authApi, groupsApi, electionsApi } from "@/services/api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Receipt {
  electionTitle: string;
  groupName: string;
  receiptCode: string;
  date: string;
}

interface AppContextType {
  // Auth state
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;

  // Role (derived from current group context)
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;

  // Data
  groups: Group[];
  elections: Election[];
  isLoadingGroups: boolean;
  isLoadingElections: boolean;

  // Voting state (local session receipts)
  votedElectionIds: Set<string>;
  receipts: Record<string, Receipt>;

  biometricsEnabled: boolean;
  setBiometricsEnabled: (enabled: boolean) => void;

  // Auth actions
  login: (
    email: string,
    password: string
  ) => Promise<{ token: string; user: User }>;
  loginWithToken: (token: string, preloadedUser?: User) => Promise<User>;
  logout: (clearAccount?: boolean) => void;
  setAuthUser: (token: string, user: User) => void;
  updateProfile: (name: string, phone?: string) => Promise<void>;
  refreshVoteHistory: () => Promise<void>;

  // Group actions
  loadMyGroups: () => Promise<void>;
  joinGroup: (code: string) => Promise<Group>;
  createGroup: (name: string) => Promise<Group>;
  updateGroup: (groupId: string, name: string, description?: string) => Promise<Group>;
  deleteGroup: (groupId: string) => Promise<void>;

  // Election actions
  loadGroupElections: (groupId: string) => Promise<void>;
  updateElection: (electionId: string, payload: { title: string; description?: string; fechaFin?: string }) => Promise<Election>;
  deleteElection: (electionId: string) => Promise<void>;
  deleteCandidate: (electionId: string, candidateId: string) => Promise<void>;
  castVote: (
    electionId: string,
    candidateId: string,
    election?: Election
  ) => Promise<string>;
  hasVoted: (electionId: string) => boolean;
  canManageGroup: (groupId: string) => boolean;
  getGroupRole: (groupId: string) => UserRole;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AppContext = createContext<AppContextType | undefined>(undefined);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: React.ReactNode }) {
  // Auth state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  // Role state
  const [currentRole, setCurrentRole] = useState<UserRole>("votante");

  // Data state
  const [groups, setGroups] = useState<Group[]>([]);
  const [elections, setElections] = useState<Election[]>([]);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);
  const [isLoadingElections, setIsLoadingElections] = useState(false);

  // Voting receipts (local session only — server is source of truth for hasVoted)
  const [votedElectionIds, setVotedElectionIds] = useState<Set<string>>(
    new Set()
  );
  const [receipts, setReceipts] = useState<Record<string, Receipt>>({});

  const [biometricsEnabled, setBiometricsEnabled] = useState(false);

  // ── Restore vote history from DB ──────────────────────────────────────────
  const refreshVoteHistory = useCallback(async () => {
    try {
      const history = await authApi.getUserVoteHistory();
      const restoredReceipts: Record<string, Receipt> = {};
      const restoredIds = new Set<string>();
      for (const item of history) {
        restoredIds.add(item.eleccionId);
        restoredReceipts[item.eleccionId] = {
          electionTitle: item.eleccionTitulo,
          groupName: item.grupoNombre,
          receiptCode: item.codigoRecibo,
          date: new Date(item.emitidoEn).toLocaleDateString("es-MX", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        };
      }
      setVotedElectionIds(restoredIds);
      setReceipts(restoredReceipts);
    } catch {
      // Non-critical
    }
  }, []);

  // ── Restore session from localStorage ──────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem("vs_jwt_token");
    if (!token) {
      setIsLoadingAuth(false);
      return;
    }
    authApi
      .getMe()
      .then(async (user) => {
        setCurrentUser(user);
        if (user.role) setCurrentRole(user.role);
        setIsAuthenticated(true);
        setBiometricsEnabled(user.biometricEnabled ?? false);
        saveAccountInfo(user.email, user.name);
        await refreshVoteHistory();
      })
      .catch(() => {
        // Token expired or invalid — clear it
        localStorage.removeItem("vs_jwt_token");
      })
      .finally(() => setIsLoadingAuth(false));
  }, [refreshVoteHistory]);

  // ── Auth helpers ────────────────────────────────────────────────────────────
  const setAuthUser = useCallback((token: string, user: User) => {
    localStorage.setItem("vs_jwt_token", token);
    setCurrentUser(user);
    if (user.role) setCurrentRole(user.role);
    setIsAuthenticated(true);
    setBiometricsEnabled(user.biometricEnabled ?? false);
    // Save account info for lock screen
    saveAccountInfo(user.email, user.name);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await authApi.login(email, password);
      setAuthUser(result.token, result.user);
      await refreshVoteHistory();
      return result;
    },
    [setAuthUser, refreshVoteHistory]
  );

  const loginWithToken = useCallback(
    async (token: string, preloadedUser?: User): Promise<User> => {
      localStorage.setItem("vs_jwt_token", token);
      let user = preloadedUser;
      if (!user || !user.name || user.name === "Usuario") {
        try {
          user = await authApi.getMe();
        } catch {
          if (!user) throw new Error("No se pudo obtener el perfil");
        }
      }
      setCurrentUser(user);
      if (user.role) setCurrentRole(user.role);
      setIsAuthenticated(true);
      setBiometricsEnabled(user.biometricEnabled ?? false);
      saveAccountInfo(user.email, user.name);
      await refreshVoteHistory();
      return user;
    },
    [refreshVoteHistory]
  );

  const logout = useCallback((clearAccount = true) => {
    localStorage.removeItem("vs_jwt_token");
    setCurrentUser(null);
    setIsAuthenticated(false);
    setGroups([]);
    setElections([]);
    setVotedElectionIds(new Set());
    setReceipts({});
    setCurrentRole("votante");
    // Only clear saved account on full manual logout (not on lock)
    if (clearAccount) clearSavedAccount();
  }, []);

  // ── Group actions ───────────────────────────────────────────────────────────
  const loadMyGroups = useCallback(async () => {
    setIsLoadingGroups(true);
    try {
      const data = await groupsApi.getMyGroups();
      setGroups(data);
      // Derive role: if any group has admin role, set admin globally
      const hasAdmin = data.some((g) => g.role === "administrador");
      if (hasAdmin) setCurrentRole("administrador");
    } finally {
      setIsLoadingGroups(false);
    }
  }, []);

  const joinGroup = useCallback(async (code: string): Promise<Group> => {
    const group = await groupsApi.joinGroup(code);
    setGroups((prev) => {
      if (prev.find((g) => g.id === group.id)) return prev;
      return [...prev, group];
    });
    return group;
  }, []);

  const createGroup = useCallback(async (name: string): Promise<Group> => {
    const group = await groupsApi.createGroup(name);
    setGroups((prev) => [...prev, group]);
    setCurrentRole("administrador");
    return group;
  }, []);

  // ── Election actions ────────────────────────────────────────────────────────
  const loadGroupElections = useCallback(async (groupId: string) => {
    setIsLoadingElections(true);
    try {
      const data = await electionsApi.getGroupElections(groupId);
      setElections(data);
      setVotedElectionIds((prev) => {
        const next = new Set(prev);
        data.forEach((e) => {
          if (e.hasVoted) next.add(e.id);
        });
        return next;
      });
    } finally {
      setIsLoadingElections(false);
    }
  }, []);

  const castVote = useCallback(
    async (
      electionId: string,
      candidateId: string,
      election?: Election
    ): Promise<string> => {
      const result = await electionsApi.castVote(electionId, candidateId);
      const receiptCode = result.receiptCode;

      setVotedElectionIds((prev) => new Set(prev).add(electionId));
      setElections((prev) =>
        prev.map((e) =>
          e.id === electionId
            ? { ...e, hasVoted: true, votesCast: (e.votesCast || 0) + 1 }
            : e
        )
      );
      setReceipts((prev) => ({
        ...prev,
        [electionId]: {
          electionTitle: election?.title || "Elección",
          groupName: election?.groupName || "Grupo",
          receiptCode,
          date: new Date().toLocaleDateString("es-MX", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        },
      }));

      return receiptCode;
    },
    []
  );

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const hasVoted = useCallback(
    (electionId: string) => votedElectionIds.has(electionId),
    [votedElectionIds]
  );

  const getGroupRole = useCallback(
    (groupId: string): UserRole => {
      const group = groups.find((g) => g.id === groupId);
      return group?.role || currentRole;
    },
    [groups, currentRole]
  );

  const canManageGroup = useCallback(
    (groupId: string) => {
      const role = getGroupRole(groupId);
      return role === "administrador";
    },
    [getGroupRole]
  );

  const updateProfile = useCallback(async (name: string, phone?: string) => {
    await authApi.updateProfile(name, phone);
    const me = await authApi.getMe();
    setCurrentUser(me);
  }, []);

  const updateGroup = useCallback(async (groupId: string, name: string, description = "") => {
    const updated = await groupsApi.updateGroup(groupId, name, description);
    setGroups((prev) => prev.map((g) => (g.id === groupId ? updated : g)));
    return updated;
  }, []);

  const updateElection = useCallback(
    async (electionId: string, payload: { title: string; description?: string; fechaFin?: string }) => {
      const updated = await electionsApi.updateElection(electionId, payload);
      setElections((prev) => prev.map((e) => (e.id === electionId ? updated : e)));
      return updated;
    },
    []
  );

  const deleteGroup = useCallback(async (groupId: string) => {
    await groupsApi.deleteGroup(groupId);
    setGroups((prev) => prev.filter((g) => g.id !== groupId));
  }, []);

  const deleteElection = useCallback(
    async (electionId: string) => {
      // Find the election to know its groupId before deletion
      const target = elections.find((e) => e.id === electionId);
      const targetGroupId = target?.groupId;

      await electionsApi.deleteElection(electionId);

      // 1. Remove from elections state
      setElections((prev) => prev.filter((e) => e.id !== electionId));

      // 2. Immediately decrement the counter in the groups state
      setGroups((prev) =>
        prev.map((g) => {
          if (!targetGroupId || g.id === targetGroupId) {
            return {
              ...g,
              electionsCount: Math.max(0, (g.electionsCount || 0) - 1),
            };
          }
          return g;
        })
      );

      // 3. Sync groups with server in the background
      loadMyGroups().catch(() => {});
    },
    [elections, loadMyGroups]
  );

  const deleteCandidate = useCallback(async (electionId: string, candidateId: string) => {
    const { candidatesApi } = await import("@/services/api");
    await candidatesApi.deleteCandidate(electionId, candidateId);
    setElections((prev) =>
      prev.map((e) =>
        e.id === electionId
          ? { ...e, candidates: (e.candidates || []).filter((c) => c.id !== candidateId) }
          : e
      )
    );
  }, []);

  return (
    <AppContext.Provider
      value={{
        currentUser,
        isAuthenticated,
        isLoadingAuth,
        currentRole,
        setCurrentRole,
        groups,
        elections,
        isLoadingGroups,
        isLoadingElections,
        votedElectionIds,
        receipts,
        biometricsEnabled,
        setBiometricsEnabled,
        login,
        loginWithToken,
        logout,
        setAuthUser,
        updateProfile,
        refreshVoteHistory,
        loadMyGroups,
        joinGroup,
        createGroup,
        updateGroup,
        deleteGroup,
        loadGroupElections,
        updateElection,
        deleteElection,
        deleteCandidate,
        castVote,
        hasVoted,
        canManageGroup,
        getGroupRole,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
