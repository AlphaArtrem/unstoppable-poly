/** Display only. Signed compact dollars: "+$1.2M", "-$340". */
export function signedUsd(amount: string | null | undefined): string {
  if (amount == null) return "-";
  const n = Number(amount);
  if (!Number.isFinite(n)) return "-";
  const body = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(Math.abs(n));
  return `${n < 0 ? "-" : n > 0 ? "+" : ""}$${body}`;
}

export const tone = (amount: string | null | undefined): "pos" | "neg" | "" => {
  const n = Number(amount);
  return n > 0 ? "pos" : n < 0 ? "neg" : "";
};
