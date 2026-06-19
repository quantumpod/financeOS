import { useClerk, useUser } from "@clerk/expo";
import { useQuery } from "@tanstack/react-query";
import { RefreshControl, StyleSheet, Text, View } from "react-native";
import { Button, Card, Empty, ErrorCard, LoadingView, Metric, Pill, Screen, SectionTitle, commonStyles } from "@/components/ui";
import { useMobileApi } from "@/lib/api";
import type { DashboardData } from "@/lib/types";
import { colors, currency, shortDate, spacing } from "@/theme";

export default function DashboardPage() {
  const api = useMobileApi();
  const { user } = useUser();
  const { signOut } = useClerk();
  const query = useQuery({ queryKey: ["mobile-dashboard"], queryFn: () => api.request<DashboardData>("/api/mobile/dashboard") });

  if (query.isLoading) return <LoadingView />;
  const data = query.data;

  return (
    <Screen
      title={`Hello${user?.firstName ? `, ${user.firstName}` : ""}`}
      subtitle="A live view of your financial operating system."
      action={<Button label="Sign out" onPress={() => signOut()} variant="secondary" />}
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={query.refetch} tintColor={colors.primary} />}
    >
      {query.error ? <ErrorCard message={query.error.message} /> : null}
      {data ? (
        <>
          <View style={styles.metricGrid}>
            <Metric label="Health score" value={`${data.metrics.healthScore}/100`} accent={data.metrics.healthScore >= 70 ? colors.success : colors.warning} />
            <Metric label="Available cash" value={currency(data.metrics.availableCash)} />
            <Metric label="Monthly income" value={currency(data.metrics.monthlyIncome)} accent={colors.info} />
            <Metric label="Monthly spend" value={currency(data.metrics.monthlyExpenses)} accent={colors.warning} />
            <Metric label="Net worth" value={currency(data.metrics.netWorth)} accent={data.metrics.netWorth >= 0 ? colors.success : colors.danger} />
            <Metric label="Total debt" value={currency(data.metrics.totalDebt)} accent={colors.danger} />
          </View>

          <SectionTitle>Alerts</SectionTitle>
          {data.alerts.length ? data.alerts.map((alert, index) => (
            <Card key={`${alert.title}-${index}`}>
              <View style={commonStyles.row}>
                <Text style={styles.cardTitle}>{alert.title}</Text>
                <Pill tone={alert.severity === "critical" ? "danger" : "warning"}>{alert.severity}</Pill>
              </View>
              <Text style={commonStyles.muted}>{alert.body}</Text>
            </Card>
          )) : <Empty>No urgent alerts. That is a very good kind of quiet.</Empty>}

          <SectionTitle>Next 30 days</SectionTitle>
          {data.timeline.upcomingBills.length ? (
            <Card>
              {data.timeline.upcomingBills.map((bill, index) => (
                <View key={bill.id}>
                  <View style={commonStyles.row}>
                    <View style={styles.flex}>
                      <Text style={commonStyles.text}>{bill.label}</Text>
                      <Text style={commonStyles.muted}>{shortDate(bill.date)}</Text>
                    </View>
                    <Text style={commonStyles.money}>{currency(bill.amount)}</Text>
                  </View>
                  {index < data.timeline.upcomingBills.length - 1 ? <View style={commonStyles.divider} /> : null}
                </View>
              ))}
            </Card>
          ) : <Empty>No bills are due in the next 30 days.</Empty>}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  metricGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  cardTitle: { color: colors.text, fontSize: 15, fontWeight: "800", flex: 1 },
  flex: { flex: 1 }
});
