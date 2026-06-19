export type DashboardMetric = {
  label: string;
  value: string;
  helper?: string;
  tone?: "cash" | "income" | "expense" | "debt" | "tax" | "neutral";
};

export type ChartPoint = {
  label: string;
  income?: number;
  expense?: number;
  cash?: number;
  debt?: number;
  value?: number;
};
