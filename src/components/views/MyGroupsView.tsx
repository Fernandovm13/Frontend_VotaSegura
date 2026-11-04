"use client";

import React from "react";
import {
  GraduationCap,
  BookOpen,
  Building2,
  Palette,
  ChevronRight,
  Plus,
  Loader2,
} from "lucide-react";
import { BottomNav } from "@/components/ui/BottomNav";
import { Group } from "@/types";
import { useApp } from "@/context/AppContext";

interface MyGroupsViewProps {
  onSelectGroup: (group: Group) => void;
  onJoinGroup: () => void;
  onCreateGroup?: () => void;
  onProfileClick: () => void;
}

const GROUP_ICONS = [GraduationCap, BookOpen, Building2, Palette];

export function MyGroupsView({
  onSelectGroup,
  onJoinGroup,
  onCreateGroup,
  onProfileClick,
}: MyGroupsViewProps) {
  const { groups, currentUser, currentRole, isLoadingGroups } = useApp();

  return (
    <div className="flex-1 flex flex-col h-full -m-4 sm:-m-6 md:-m-8 bg-[#F9F9FC] overflow-hidden animate-fade-in">
      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-4 pt-4 sm:px-6 sm:pt-6 md:px-8 md:pt-8 pb-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <span className="text-xs font-medium text-gray-400 block mb-0.5">
              Hola, {currentUser?.name ? currentUser.name.split(" ")[0] : "Usuario"}
            </span>
            <h1 className="text-2xl font-bold text-[#1E1B2E] tracking-tight">
              Mis grupos
            </h1>
          </div>

          {/* User Avatar */}
          <button
            onClick={onProfileClick}
            type="button"
            className="w-10 h-10 rounded-full bg-[#EEEAFF] text-[#6C5CE7] font-semibold text-xs flex items-center justify-center border border-[#6C5CE7]/10 hover:bg-[#E2DAFF] transition-all cursor-pointer shadow-sm"
          >
            {currentUser?.name
              ? currentUser.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
              : "U"}
          </button>
        </div>

        {/* Groups List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-5">
          {isLoadingGroups ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 text-[#6C5CE7] animate-spin" />
            </div>
          ) : groups.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-sm text-gray-400">Aún no perteneces a ningún grupo.</p>
              <p className="text-xs text-gray-300 mt-1">Únete a uno con un código de invitación.</p>
            </div>
          ) : (
            groups.map((group, idx) => {
            const IconComp = GROUP_ICONS[idx % GROUP_ICONS.length];
            const hasActive = group.electionsCount > 0;
            const isAdminOfGroup =
              group.role === "administrador" || currentRole === "administrador";

            return (
              <div
                key={group.id}
                onClick={() => onSelectGroup(group)}
                className="p-3.5 bg-white rounded-2xl border border-gray-100/90 shadow-sm flex items-center justify-between hover:border-gray-200 hover:shadow-md transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3.5 min-w-0 pr-2">
                  <div className="w-11 h-11 rounded-2xl bg-[#EEEAFF] flex items-center justify-center text-[#6C5CE7] shrink-0 group-hover:bg-[#E2DAFF] transition-colors">
                    <IconComp className="w-5 h-5" />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#1E1B2E] truncate">
                      {group.name}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs mt-0.5">
                      {hasActive ? (
                        <span className="text-emerald-600 font-medium flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                          {group.electionsCount}{" "}
                          {group.electionsCount === 1
                            ? "elección"
                            : "elecciones"}
                        </span>
                      ) : (
                        <span className="text-gray-400 font-normal flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-gray-300 inline-block" />
                          Sin elecciones
                        </span>
                      )}

                      {isAdminOfGroup && (
                        <span className="text-gray-400 font-normal">
                          · Administras
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-gray-500 shrink-0 transition-colors" />
              </div>
            );
            })
          )}
        </div>

        {/* Actions - Role Scoped */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1 mb-2">
          <button
            type="button"
            onClick={onJoinGroup}
            className="flex-1 py-3.5 px-4 rounded-2xl border border-gray-200/90 bg-white font-medium text-sm text-gray-700 hover:bg-gray-50 hover:border-gray-300 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm active:scale-[0.99]"
          >
            <Plus className="w-4 h-4 text-gray-500" />
            Unirme a un grupo
          </button>

          {onCreateGroup && (
            <button
              type="button"
              onClick={onCreateGroup}
              className="flex-1 py-3 px-4 rounded-2xl border border-[#6C5CE7]/30 bg-[#EEEAFF]/40 hover:bg-[#EEEAFF]/80 text-center text-sm text-[#6C5CE7] font-semibold transition-all cursor-pointer"
            >
              Crear un grupo nuevo
            </button>
          )}
        </div>
      </div>

      {/* Pinned Bottom Navigation */}
      <BottomNav
        activeTab="grupos"
        onTabChange={(tab) => {
          if (tab === "perfil") onProfileClick();
        }}
      />
    </div>
  );
}
