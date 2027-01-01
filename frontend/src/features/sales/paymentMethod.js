// Canonical payment method values: "cash" | "mpesa" | "credit".

export function normalizePaymentMethod(value) {
  if (!value) return "";
  const v = String(value).trim().toLowerCase().replace(/[-_\s]/g, "");
  if (v === "mpesa") return "mpesa";
  if (v === "cash") return "cash";
  if (v === "credit") return "credit";
  return v;
}

export function formatPaymentMethod(value) {
  const n = normalizePaymentMethod(value);
  if (n === "mpesa") return "M-Pesa";
  if (n === "cash") return "Cash";
  if (n === "credit") return "Credit";
  return value || "—";
}