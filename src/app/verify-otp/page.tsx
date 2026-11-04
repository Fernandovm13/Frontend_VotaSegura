"use client";

import { useRouter } from "next/navigation";
import { MobileFrame } from "@/components/ui/MobileFrame";
import { VerifyOtpView } from "@/components/views/VerifyOtpView";

export default function VerifyOtpPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#ECEAE6] flex items-center justify-center p-4">
      <MobileFrame>
        <VerifyOtpView
          onBack={() => router.push("/register")}
          onVerified={() => router.push("/login")}
        />
      </MobileFrame>
    </div>
  );
}
