/**
 * VotaSegura - Funciones de sanitización y restricción estricta de caracteres
 * Limpia y restringe caracteres especiales o símbolos según la lógica de cada campo.
 */

/**
 * Nombres de personas (usuarios, candidatos).
 * Solo permite letras (incluyendo acentos y ñ/ü) y espacios.
 * Bloquea números y cualquier símbolo o signo especial.
 */
export function sanitizePersonName(value: string): string {
  if (!value) return "";
  return value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, "");
}

/**
 * Cargo o Puesto (ej. "Presidente", "Secretario", "Vocal").
 * Solo permite letras, números y espacios.
 * Bloquea símbolos, signos y caracteres de inyección.
 */
export function sanitizePosition(value: string): string {
  if (!value) return "";
  return value.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s]/g, "");
}

/**
 * Título de una elección (ej. "Eleccion Consejo Estudiantil").
 * Solo permite letras y espacios.
 * Bloquea números, símbolos, signos especiales y caracteres peligrosos.
 */
export function sanitizeTitle(value: string): string {
  if (!value) return "";
  return value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, "");
}

/**
 * Nombre de grupo (ej. "Comite Vecinal 2026", "Grupo 5B").
 * Solo permite letras, números y espacios.
 * Bloquea cualquier símbolo o signo.
 */
export function sanitizeGroupName(value: string): string {
  if (!value) return "";
  return value.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s]/g, "");
}

/**
 * Código de unión a grupo (ej. "K7P-2QX").
 * Solo permite letras mayúsculas, dígitos y guiones.
 */
export function sanitizeGroupCode(value: string): string {
  if (!value) return "";
  return value.toUpperCase().replace(/[^A-Z0-9\-]/g, "");
}

/**
 * Descripciones (de grupos, elecciones o candidatos).
 * Solo permite letras, números, espacios, puntos y comas.
 * Bloquea absolutamente todos los demás signos y símbolos.
 */
export function sanitizeDescription(value: string): string {
  if (!value) return "";
  return value.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s\.\,]/g, "");
}


