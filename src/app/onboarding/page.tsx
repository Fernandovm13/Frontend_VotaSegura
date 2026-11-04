"use client";

import { useRouter } from "next/navigation";
import { MobileFrame } from "@/components/ui/MobileFrame";
import { WelcomeView } from "@/components/views/WelcomeView";

export default function OnboardingPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#ECEAE6] flex items-center justify-center p-4">
      <MobileFrame>
        <WelcomeView
          onStart={() => router.push("/register")}
          onLogin={() => router.push("/login")}
        />
      </MobileFrame>
    </div>
  );
}
