"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { formatCurrency } from "@/lib/utils";

type Point = {
  label: string;
  income?: number;
  expense?: number;
  cash?: number;
  debt?: number;
  value?: number;
};

const palette = ["#0891b2", "#16a34a", "#f59e0b", "#7c3aed", "#dc2626", "#475569"];

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color?: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-card p-3 text-sm shadow-lg">
      <p className="mb-1 font-medium">{label}</p>
      <div className="grid gap-1">
        {payload.map((item) => (
          <p key={item.name} className="flex items-center gap-2 text-muted-foreground">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
            {item.name}: <span className="font-medium text-foreground">{formatCurrency(item.value)}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

export function IncomeExpenseChart({ data }: { data: Point[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `$${Number(value) / 1000}k`} />
        <Tooltip content={<ChartTooltip />} />
        <Bar dataKey="income" name="Income" fill="#0891b2" radius={[4, 4, 0, 0]} />
        <Bar dataKey="expense" name="Expense" fill="#dc2626" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CashFlowChart({ data }: { data: Point[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `$${Number(value) / 1000}k`} />
        <Tooltip content={<ChartTooltip />} />
        <Area type="monotone" dataKey="cash" name="Cash flow" stroke="#16a34a" fill="#16a34a" fillOpacity={0.18} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function DebtTrendChart({ data }: { data: Point[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `$${Number(value) / 1000}k`} />
        <Tooltip content={<ChartTooltip />} />
        <Line type="monotone" dataKey="debt" name="Debt" stroke="#f59e0b" strokeWidth={3} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function DistributionChart({ data, name }: { data: Point[]; name: string }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="label" innerRadius={54} outerRadius={86} paddingAngle={3}>
          {data.map((_, index) => (
            <Cell key={index} fill={palette[index % palette.length]} />
          ))}
        </Pie>
        <Tooltip content={<ChartTooltip label={name} />} />
      </PieChart>
    </ResponsiveContainer>
  );
}
