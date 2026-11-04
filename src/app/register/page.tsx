"use client";

import { useRouter } from "next/navigation";
import { MobileFrame } from "@/components/ui/MobileFrame";
import { RegisterView } from "@/components/views/RegisterView";

export default function RegisterPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#ECEAE6] flex items-center justify-center p-4">
      <MobileFrame>
        <RegisterView
          onBack={() => router.push("/onboarding")}
          onSubmit={() => router.push("/verify-otp")}
          onLogin={() => router.push("/login")}
        />
      </MobileFrame>
    </div>
  );
}
