import { useQuery } from "@tanstack/react-query";
import { RefreshControl, StyleSheet, Text, View } from "react-native";
import { Card, Empty, ErrorCard, LoadingView, Metric, Pill, Screen, SectionTitle, commonStyles } from "@/components/ui";
import { useMobileApi } from "@/lib/api";
import type { FreedomData } from "@/lib/types";
import { colors, currency, shortDate, spacing } from "@/theme";

export default function FreedomPage() {
  const api = useMobileApi();
  const query = useQuery({ queryKey: ["mobile-freedom"], queryFn: () => api.request<FreedomData>("/api/mobile/freedom") });
  if (query.isLoading) return <LoadingView />;
  const data = query.data;

  return (
    <Screen title="Freedom engine" subtitle="Your deterministic path from today's cash flow to debt freedom." refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={query.refetch} tintColor={colors.primary} />}>
      {query.error ? <ErrorCard message={query.error.message} /> : null}
      {data ? (
        <>
          <View style={styles.grid}>
            <Metric label="Monthly cash flow" value={currency(data.baseline.monthlyCashFlow)} accent={data.baseline.monthlyCashFlow >= 0 ? colors.success : colors.danger} />
            <Metric label="Debt-free date" value={shortDate(data.baseline.debtFreeDate)} accent={colors.primary} />
            <Metric label="Emergency target" value={currency(data.baseline.emergencyFundTarget)} accent={colors.info} />
            <Metric label="Total debt" value={currency(data.baseline.totalDebt)} accent={colors.danger} />
          </View>
          <Card>
            <View style={commonStyles.row}><Text style={styles.name}>Baseline projection</Text><Pill tone="success">{data.baseline.baselineDebtFreeMonths} months</Pill></View>
            <Text style={commonStyles.muted}>Current monthly income: {currency(data.snapshot.monthlyIncome)}</Text>
            <Text style={commonStyles.muted}>Current monthly expenses: {currency(data.snapshot.monthlyExpenses)}</Text>
            <Text style={commonStyles.muted}>Emergency fund gap: {currency(data.baseline.emergencyFundGap)}</Text>
          </Card>

          <SectionTitle>Goals</SectionTitle>
          {data.goals.length ? data.goals.map((goal) => {
            const progress = goal.targetAmount > 0 ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100)) : 0;
            return (
              <Card key={goal.id}>
                <View style={commonStyles.row}><Text style={styles.name}>{goal.name}</Text><Pill tone="success">{progress}%</Pill></View>
                <View style={styles.track}><View style={[styles.fill, { width: `${progress}%` }]} /></View>
                <View style={commonStyles.row}><Text style={commonStyles.muted}>{currency(goal.currentAmount)} saved</Text><Text style={commonStyles.text}>{currency(goal.targetAmount)}</Text></View>
              </Card>
            );
          }) : <Empty>No goals yet. Create a goal in the web dashboard to track it here.</Empty>}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  name: { color: colors.text, fontSize: 16, fontWeight: "800", flex: 1 },
  track: { height: 8, borderRadius: 8, backgroundColor: colors.surfaceRaised, overflow: "hidden" },
  fill: { height: 8, borderRadius: 8, backgroundColor: colors.primary }
});
