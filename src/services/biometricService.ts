/**
 * VotaSegura - WebAuthn / Biometric Service
 *
 * Uses the Web Authentication API (WebAuthn / FIDO2) to:
 * 1. Register a biometric credential tied to the user's account (saves to DB)
 * 2. Authenticate using that credential (login + vote confirmation)
 *
 * Scopes biometric registration per-user email so registering on one account
 * does NOT activate it for other accounts on the same device.
 */

import { saveAccountInfo } from "./sessionService";
import { User, UserRole } from "@/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("vs_jwt_token") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// Convert base64 / base64url string to ArrayBuffer
function base64urlToBuffer(base64url: string): ArrayBuffer {
  let base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4 !== 0) {
    base64 += "=";
  }
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const view = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    view[i] = binary.charCodeAt(i);
  }
  return buffer;
}

// Convert ArrayBuffer to base64url string
function bufferToBase64url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

// Check if WebAuthn is available + device has biometric
export async function isBiometricAvailable(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (!window.PublicKeyCredential) return false;
  try {
    const available =
      await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    return available;
  } catch {
    return false;
  }
}

// Helper: Save credential ID for specific user email
export function saveUserBiometricCredential(email: string, credentialId: string): void {
  if (typeof window === "undefined" || !email) return;
  const key = "vs_bio_cred_" + email.toLowerCase().trim();
  localStorage.setItem(key, credentialId);
}

// Helper: Remove biometric credential for specific user email
export function clearBiometricCredential(email?: string): void {
  if (typeof window === "undefined") return;
  if (email) {
    localStorage.removeItem("vs_bio_cred_" + email.toLowerCase().trim());
  }
}

// Helper: Check if biometric is registered for specific user email
export function hasBiometricCredential(email?: string): boolean {
  if (typeof window === "undefined") return false;
  const targetEmail = email || localStorage.getItem("vs_saved_email");
  if (!targetEmail) return false;
  const key = "vs_bio_cred_" + targetEmail.toLowerCase().trim();
  return !!localStorage.getItem(key);
}

// Register a biometric credential for the current user
export async function registerBiometric(
  userId: string,
  userName: string,
  userEmail: string
): Promise<void> {
  if (!window.PublicKeyCredential) {
    throw new Error("Tu dispositivo no soporta autenticación biométrica");
  }

  const currentHostname = window.location.hostname;

  // 1. Request registration challenge from backend (requires auth token)
  const desafioRes = await fetch(`${API_BASE_URL}/auth/biometria/registro/desafio`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({
      tipoAutenticador: "platform_authenticator",
      domain: currentHostname
    }),
  });

  if (!desafioRes.ok) {
    const err = await desafioRes.json().catch(() => ({}));
    throw new Error(err?.detail || err?.message || "No se pudo obtener el desafío de registro");
  }

  const desafioJson = await desafioRes.json();
  const challengeData = desafioJson.data || desafioJson;
  const challenge: string = challengeData.challenge;

  // 2. Create credential via WebAuthn => triggers fingerprint/Face ID on device
  const credential = await navigator.credentials.create({
    publicKey: {
      challenge: base64urlToBuffer(challenge),
      rp: {
        name: "VotaSegura",
        id: currentHostname,
      },
      user: {
        id: base64urlToBuffer(btoa(userId).replace(/=/g, "")),
        name: userEmail,
        displayName: userName,
      },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },   // ES256
        { type: "public-key", alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
        residentKey: "preferred",
      },
      timeout: 60000,
      attestation: "none",
    },
  }) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error("No se pudo registrar la huella. Intenta de nuevo.");
  }

  const response = credential.response as AuthenticatorAttestationResponse;

  // Extract public key
  let clavePublica = "";
  try {
    const pkBuffer = response.getPublicKey?.();
    clavePublica = pkBuffer ? bufferToBase64url(pkBuffer) : bufferToBase64url(response.attestationObject);
  } catch {
    clavePublica = bufferToBase64url(response.attestationObject);
  }

  // 3. Confirm registration with backend => saves to credenciales_biometricas table
  const confirmarRes = await fetch(`${API_BASE_URL}/auth/biometria/registro/confirmar`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({
      challenge,
      credentialId: credential.id,
      clavePublica,
      attestationObject: bufferToBase64url(response.attestationObject),
      clientDataJSON: bufferToBase64url(response.clientDataJSON),
      tipoAutenticador: "platform_authenticator",
      dispositivo: (navigator.userAgent || "mobile").substring(0, 90),
    }),
  });

  if (!confirmarRes.ok) {
    const err = await confirmarRes.json().catch(() => ({}));
    if (confirmarRes.status === 409) {
      saveUserBiometricCredential(userEmail, credential.id);
      return;
    }
    throw new Error(err?.detail || err?.message || "No se pudo completar el registro biométrico");
  }

  saveUserBiometricCredential(userEmail, credential.id);
}

// Authenticate with biometric (login or vote confirmation)
export async function authenticateWithBiometric(
  email?: string
): Promise<{ success: boolean; token?: string; user?: User }> {
  if (!window.PublicKeyCredential) {
    throw new Error("Tu dispositivo no soporta autenticación biométrica");
  }

  const currentHostname = window.location.hostname;
  const targetEmail = email || (typeof window !== "undefined" ? localStorage.getItem("vs_saved_email") : null) || "";

  // 1. Get authentication challenge from backend
  const desafioRes = await fetch(`${API_BASE_URL}/auth/biometria/login/desafio`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correo: targetEmail }),
  });

  if (!desafioRes.ok) {
    const err = await desafioRes.json().catch(() => ({}));
    throw new Error(err?.detail || err?.message || "No se pudo obtener desafío de autenticación");
  }

  const desafioJson = await desafioRes.json();
  const challengeData = desafioJson.data || desafioJson;
  const challenge: string = challengeData.challenge;

  const storedCredId = targetEmail ? localStorage.getItem("vs_bio_cred_" + targetEmail.toLowerCase().trim()) : null;
  const serverCreds: PublicKeyCredentialDescriptor[] = (challengeData.allowCredentials || []).map(
    (c: { credentialId: string; tipo: string }) => ({
      type: "public-key" as const,
      id: base64urlToBuffer(c.credentialId),
      transports: ["internal"] as AuthenticatorTransport[],
    })
  );

  const allowCredentials: PublicKeyCredentialDescriptor[] =
    serverCreds.length > 0
      ? serverCreds
      : storedCredId
      ? [{ type: "public-key", id: base64urlToBuffer(storedCredId), transports: ["internal"] as AuthenticatorTransport[] }]
      : [];

  // 2. Perform biometric authentication => triggers fingerprint/Face ID
  const credential = await navigator.credentials.get({
    publicKey: {
      challenge: base64urlToBuffer(challenge),
      rpId: currentHostname,
      userVerification: "required",
      timeout: 60000,
      allowCredentials,
    },
  }) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error("Autenticación cancelada o fallida");
  }

  const response = credential.response as AuthenticatorAssertionResponse;

  // 3. Validate with backend and get JWT
  const validarRes = await fetch(`${API_BASE_URL}/auth/biometria/login/validar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      credentialId: credential.id,
      challenge,
      firma: bufferToBase64url(response.signature),
      authenticatorData: bufferToBase64url(response.authenticatorData),
      clientDataJSON: bufferToBase64url(response.clientDataJSON),
    }),
  });

  if (validarRes.ok) {
    const json = await validarRes.json();
    const data = json.data || json;
    const token = data.accessToken || data.token;
    const userEmail = data.usuario?.correo || targetEmail;
    if (token && userEmail) {
      saveUserBiometricCredential(userEmail, credential.id);
      localStorage.setItem("vs_jwt_token", token);
      if (data.usuario?.nombre) {
        saveAccountInfo(userEmail, data.usuario.nombre);
      }
    }

    const user: User | undefined = data.usuario
      ? {
          id: data.usuario.id,
          name: data.usuario.nombre,
          email: data.usuario.correo,
          biometricEnabled: true,
        }
      : undefined;

    return { success: true, token, user };
  }

  const errData = await validarRes.json().catch(() => ({}));
  throw new Error(errData?.detail || errData?.message || "Autenticación biométrica fallida");
}

