import { useQuery } from "@tanstack/react-query";
import { RefreshControl, StyleSheet, Text, View } from "react-native";
import { Card, Empty, ErrorCard, LoadingView, Metric, Pill, Screen, SectionTitle, commonStyles } from "@/components/ui";
import { useMobileApi } from "@/lib/api";
import type { DebtData } from "@/lib/types";
import { colors, currency, spacing } from "@/theme";

export default function DebtPage() {
  const api = useMobileApi();
  const query = useQuery({ queryKey: ["mobile-debt"], queryFn: () => api.request<DebtData>("/api/mobile/debt") });
  if (query.isLoading) return <LoadingView />;
  const total = (query.data?.cards.reduce((sum, card) => sum + card.currentBalance, 0) ?? 0) + (query.data?.loans.reduce((sum, loan) => sum + loan.balance, 0) ?? 0);
  const interest = (query.data?.cards.reduce((sum, card) => sum + card.monthlyInterest, 0) ?? 0) + (query.data?.loans.reduce((sum, loan) => sum + loan.monthlyInterest, 0) ?? 0);

  return (
    <Screen title="Debt command" subtitle="See balances, utilization, and the true monthly cost of interest." refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={query.refetch} tintColor={colors.primary} />}>
      {query.error ? <ErrorCard message={query.error.message} /> : null}
      <View style={styles.grid}>
        <Metric label="Total debt" value={currency(total)} accent={colors.danger} />
        <Metric label="Monthly interest" value={currency(interest)} accent={colors.warning} />
      </View>

      <SectionTitle>Credit cards</SectionTitle>
      {query.data?.cards.length ? query.data.cards.map((card) => (
        <Card key={card.id}>
          <View style={commonStyles.row}><Text style={styles.name}>{card.cardName}</Text><Pill tone={card.utilization > 0.3 ? "warning" : "success"}>{Math.round(card.utilization * 100)}% used</Pill></View>
          <View style={commonStyles.row}><Text style={commonStyles.muted}>Balance</Text><Text style={commonStyles.money}>{currency(card.currentBalance)}</Text></View>
          <View style={commonStyles.row}><Text style={commonStyles.muted}>APR · minimum</Text><Text style={commonStyles.text}>{card.apr.toFixed(2)}% · {currency(card.minimumPayment)}</Text></View>
        </Card>
      )) : <Empty>No active credit cards.</Empty>}

      <SectionTitle>Loans</SectionTitle>
      {query.data?.loans.length ? query.data.loans.map((loan) => (
        <Card key={loan.id}>
          <Text style={styles.name}>{loan.customLender ?? loan.provider}</Text>
          <View style={commonStyles.row}><Text style={commonStyles.muted}>Balance</Text><Text style={commonStyles.money}>{currency(loan.balance)}</Text></View>
          <View style={commonStyles.row}><Text style={commonStyles.muted}>Rate · payment</Text><Text style={commonStyles.text}>{loan.interestRate.toFixed(2)}% · {currency(loan.monthlyPayment)}</Text></View>
        </Card>
      )) : <Empty>No active loans.</Empty>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  name: { color: colors.text, fontSize: 17, fontWeight: "800", flex: 1 }
});
