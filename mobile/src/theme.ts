export const colors = {
  background: "#08111F",
  surface: "#101D2F",
  surfaceRaised: "#17263A",
  border: "#24354C",
  text: "#F6F8FC",
  muted: "#94A3B8",
  primary: "#2DD4BF",
  primaryDark: "#0F766E",
  info: "#60A5FA",
  warning: "#FBBF24",
  danger: "#FB7185",
  success: "#34D399",
  white: "#FFFFFF"
} as const;

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 24
} as const;

export function currency(value: number | null | undefined) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value ?? 0);
}

export function shortDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}
