"use client";

import { useRouter } from "next/navigation";
import { ConfirmVoteView } from "@/components/views/ConfirmVoteView";

export default function ConfirmVotePage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#F6F5F8] flex items-center justify-center p-0 md:p-6">
      <div className="w-full min-h-screen md:min-h-[812px] md:max-w-[400px] md:h-[844px] bg-[#F9F9FC] md:rounded-[40px] md:shadow-lg md:border border-gray-200/80 overflow-hidden flex flex-col p-6">
        <ConfirmVoteView
          candidate={{
            id: "c1",
            name: "Valeria Ríos",
            position: "Candidata a Presidenta",
            description:
              "Biblioteca abierta 24/7 en época de exámenes y más salas de estudio.",
            avatarUrl:
              "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
          }}
          onBack={() => router.push("/candidates")}
          onChangeCandidate={() => router.push("/candidates")}
          onConfirm={() => router.push("/vote-success")}
        />
      </div>
    </div>
  );
}
