export const getErrorMessage = (error) =>
  error.response?.data?.message || error.message || "Terjadi kesalahan.";

export function parseRuas(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value !== "string" || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter(Boolean);
  } catch {
    // Format lama: satu nama ruas disimpan sebagai teks biasa.
  }
  return [value.trim()];
}

export const fieldClass =
  "h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 shadow-theme-xs outline-none focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 disabled:bg-gray-100";
export const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";
