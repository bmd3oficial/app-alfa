import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { format, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Formata uma data ISO string para formato brasileiro com timezone
 * @param dateString - Data em formato ISO (ex: "2024-01-15T10:30:00Z")
 * @param formatString - Formato de saída (padrão: "dd/MM/yyyy HH:mm")
 * @returns Data formatada em português brasileiro
 */
export function formatDate(dateString: string | Date | null | undefined, formatString: string = "dd/MM/yyyy HH:mm"): string {
  if (!dateString) return "-";

  try {
    const date = typeof dateString === 'string' ? parseISO(dateString) : dateString;
    return format(date, formatString, { locale: ptBR });
  } catch (error) {
    console.error("Erro ao formatar data:", error, dateString);
    return "-";
  }
}

/**
 * Formata apenas a data sem horário
 */
export function formatDateOnly(dateString: string | Date | null | undefined): string {
  return formatDate(dateString, "dd/MM/yyyy");
}

/**
 * Formata apenas o horário
 */
export function formatTimeOnly(dateString: string | Date | null | undefined): string {
  return formatDate(dateString, "HH:mm");
}

/**
 * Formata data e hora completa
 */
export function formatDateTime(dateString: string | Date | null | undefined): string {
  return formatDate(dateString, "dd/MM/yyyy 'às' HH:mm");
}

/**
 * Converte data do formato brasileiro para ISO
 * @param brDate - Data em formato brasileiro (dd/MM/yyyy)
 * @returns Data em formato ISO (yyyy-MM-dd)
 */
export function brDateToISO(brDate: string): string {
  if (!brDate) return "";

  try {
    const [day, month, year] = brDate.split('/');
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  } catch (error) {
    console.error("Erro ao converter data BR para ISO:", error, brDate);
    return "";
  }
}

/**
 * Converte data ISO para formato brasileiro
 * @param isoDate - Data em formato ISO (yyyy-MM-dd)
 * @returns Data em formato brasileiro (dd/MM/yyyy)
 */
export function isoDateToBR(isoDate: string): string {
  if (!isoDate) return "";

  try {
    const [year, month, day] = isoDate.split('-');
    return `${day}/${month}/${year}`;
  } catch (error) {
    console.error("Erro ao converter data ISO para BR:", error, isoDate);
    return "";
  }
}
