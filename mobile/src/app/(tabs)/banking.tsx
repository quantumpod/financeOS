import { useQuery } from "@tanstack/react-query";
import { RefreshControl, StyleSheet, Text, View } from "react-native";
import { Card, Empty, ErrorCard, LoadingView, Pill, Screen, SectionTitle, commonStyles } from "@/components/ui";
import { useMobileApi } from "@/lib/api";
import type { BankingData } from "@/lib/types";
import { colors, currency, shortDate } from "@/theme";

export default function BankingPage() {
  const api = useMobileApi();
  const query = useQuery({ queryKey: ["mobile-banking"], queryFn: () => api.request<BankingData>("/api/mobile/banking") });
  if (query.isLoading) return <LoadingView />;

  return (
    <Screen title="Banking" subtitle="Connected balances and recent account activity." refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={query.refetch} tintColor={colors.primary} />}>
      {query.error ? <ErrorCard message={query.error.message} /> : null}
      {query.data?.plaidConnections.length ? <Pill tone="success">{query.data.plaidConnections.length} Plaid connection(s) active</Pill> : <Pill>Manual accounts</Pill>}
      <SectionTitle>Accounts</SectionTitle>
      {query.data?.accounts.length ? query.data.accounts.map((account) => (
        <Card key={account.id}>
          <View style={commonStyles.row}>
            <View style={styles.flex}><Text style={styles.name}>{account.name}</Text><Text style={commonStyles.muted}>{account.institution ?? "Manual"} · {account.accountType.toLowerCase()}</Text></View>
            <Text style={styles.balance}>{currency(account.currentBalance)}</Text>
          </View>
          {account.transactions.length ? (
            <>
              <View style={commonStyles.divider} />
              {account.transactions.slice(0, 5).map((transaction) => (
                <View key={transaction.id} style={commonStyles.row}>
                  <View style={styles.flex}><Text style={commonStyles.text}>{transaction.description}</Text><Text style={commonStyles.muted}>{shortDate(transaction.postedAt)}</Text></View>
                  <Text style={[styles.transaction, { color: transaction.amount >= 0 ? colors.success : colors.text }]}>{currency(transaction.amount)}</Text>
                </View>
              ))}
            </>
          ) : <Text style={commonStyles.muted}>No recent transactions.</Text>}
        </Card>
      )) : <Empty>No bank accounts yet. Add one from the web dashboard or connect Plaid.</Empty>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  name: { color: colors.text, fontSize: 17, fontWeight: "800" },
  balance: { color: colors.primary, fontSize: 21, fontWeight: "900" },
  transaction: { fontSize: 14, fontWeight: "800" }
});
