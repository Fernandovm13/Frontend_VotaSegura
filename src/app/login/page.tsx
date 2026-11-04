"use client";

import { useRouter } from "next/navigation";
import { MobileFrame } from "@/components/ui/MobileFrame";
import { LoginView } from "@/components/views/LoginView";

export default function LoginPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#ECEAE6] flex items-center justify-center p-4">
      <MobileFrame>
        <LoginView
          onLoginSuccess={() => alert("¡Sesión iniciada con éxito!")}
          onBiometricLogin={() => alert("Sensor biométrico activado...")}
          onForgotPassword={() => alert("Enlace enviado a tu correo")}
          onRegister={() => router.push("/register")}
        />
      </MobileFrame>
    </div>
  );
}
