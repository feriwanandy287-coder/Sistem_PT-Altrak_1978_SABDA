/**
 * Enterprise Utility Library for SAS System
 */

/**
 * Formats a date string or object into the standard dd/mm/yyyy format used in the SAS system.
 * @param date - The date to format
 * @returns string - Formatted date (e.g., 02/05/2026)
 */
export const formatDate = (date: string | Date | null | undefined): string => {
  if (!date) return "---";
  
  const d = new Date(date);
  if (isNaN(d.getTime())) return "---";
  
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  
  return `${day}/${month}/${year}`;
};

/**
 * Formats a number as Indonesian Rupiah (IDR).
 * @param amount - The numeric value
 * @returns string - Formatted currency
 */
export const formatCurrency = (amount: number | null | undefined): string => {
  if (amount === null || amount === undefined) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
};

/**
 * Capitalizes the first letter of a string.
 */
export const capitalize = (str: string): string => {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};
