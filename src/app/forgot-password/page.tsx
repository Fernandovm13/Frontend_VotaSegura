"use client";

import { useRouter } from "next/navigation";
import { ForgotPasswordView } from "@/components/views/ForgotPasswordView";

export default function ForgotPasswordPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#F6F5F8] flex items-center justify-center p-0 md:p-6">
      <div className="w-full min-h-screen md:min-h-[812px] md:max-w-[400px] md:h-[844px] bg-[#F9F9FC] md:rounded-[40px] md:shadow-lg md:border border-gray-200/80 overflow-hidden flex flex-col p-6">
        <ForgotPasswordView
          onBackToLogin={() => router.push("/login")}
          onSuccess={() => router.push("/login")}
        />
      </div>
    </div>
  );
}
