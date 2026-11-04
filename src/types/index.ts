export type UserRole = "votante" | "administrador";

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  biometricEnabled: boolean;
  role?: UserRole;
}

export interface Group {
  id: string;
  name: string;
  code: string;
  description?: string;
  role: UserRole;
  electionsCount: number;
  membersCount?: number;
}

export interface Candidate {
  id: string;
  name: string;
  position: string;
  description?: string;
  avatarUrl?: string;
  votesCount?: number;
}

export interface Election {
  id: string;
  groupId: string;
  groupName: string;
  title: string;
  description: string;
  status: "activa" | "cerrada" | "borrador" | "programada";
  hasVoted: boolean;
  totalVoters: number;
  votesCast: number;
  candidates: Candidate[];
  endDate?: string;
}
