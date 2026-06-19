import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, Card, Empty, ErrorCard, Field, LoadingView, Pill, Screen, SectionTitle, commonStyles } from "@/components/ui";
import { ApiError, useMobileApi } from "@/lib/api";
import { flushPendingExpenses, getPendingExpenses, queueExpense } from "@/lib/offline-queue";
import type { ExpenseData, ExpensePayload } from "@/lib/types";
import { colors, currency, shortDate, spacing } from "@/theme";

function newExpensePayload(categoryId = ""): ExpensePayload {
  return {
    clientMutationId: `mobile-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    name: "",
    categoryId,
    amount: "",
    kind: "ONE_TIME",
    frequency: "NONE"
  };
}

export default function ExpensesPage() {
  const api = useMobileApi();
  const client = useQueryClient();
  const [form, setForm] = useState<ExpensePayload>(() => newExpensePayload());
  const [showForm, setShowForm] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const query = useQuery({ queryKey: ["mobile-expenses"], queryFn: () => api.request<ExpenseData>("/api/mobile/expenses") });

  useEffect(() => {
    getPendingExpenses().then((items) => setPendingCount(items.length));
  }, []);

  useEffect(() => {
    if (!form.categoryId && query.data?.categories[0]) setForm((value) => ({ ...value, categoryId: query.data!.categories[0].id }));
  }, [form.categoryId, query.data]);

  const create = useMutation({
    mutationFn: (payload: ExpensePayload) => api.request<{ ok: true }>("/api/mobile/expenses", { method: "POST", body: payload }),
    onSuccess: async () => {
      setForm(newExpensePayload(query.data?.categories[0]?.id));
      setShowForm(false);
      setMessage("Expense saved.");
      await client.invalidateQueries({ queryKey: ["mobile-expenses"] });
    }
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.request<{ ok: true }>(`/api/mobile/expenses/${id}`, { method: "DELETE" }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["mobile-expenses"] })
  });

  async function submit() {
    setMessage(null);
    if (!form.name.trim() || !form.amount || !form.categoryId) return setMessage("Name, amount, and category are required.");
    try {
      await create.mutateAsync(form);
    } catch (error) {
      if (error instanceof ApiError && error.status < 500) return setMessage(error.message);
      await queueExpense(form);
      const pending = await getPendingExpenses();
      setPendingCount(pending.length);
      setForm(newExpensePayload(query.data?.categories[0]?.id));
      setShowForm(false);
      setMessage("No connection. The expense is safely queued on this device.");
    }
  }

  async function syncQueue() {
    const result = await flushPendingExpenses((payload) => api.request("/api/mobile/expenses", { method: "POST", body: payload }));
    setPendingCount(result.remaining);
    setMessage(result.remaining ? `${result.remaining} expense(s) still waiting for a connection.` : `${result.synced} queued expense(s) synced.`);
    if (result.synced) await client.invalidateQueries({ queryKey: ["mobile-expenses"] });
  }

  async function refresh() {
    await syncQueue();
    await query.refetch();
  }

  if (query.isLoading) return <LoadingView />;

  return (
    <Screen
      title="Expenses"
      subtitle="Capture spending quickly—even when your connection disappears."
      action={<Button label={showForm ? "Close" : "+ Add"} onPress={() => setShowForm((value) => !value)} variant={showForm ? "secondary" : "primary"} />}
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={refresh} tintColor={colors.primary} />}
    >
      {pendingCount ? <Card style={styles.queue}><View style={commonStyles.row}><Text style={styles.queueText}>{pendingCount} offline item(s) waiting</Text><Button label="Sync" onPress={syncQueue} variant="secondary" /></View></Card> : null}
      {message ? <Card><Text style={styles.message}>{message}</Text></Card> : null}
      {query.error ? <ErrorCard message={query.error.message} /> : null}

      {showForm ? (
        <Card>
          <Field label="Expense name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} placeholder="Rent, supplies, utilities…" />
          <Field label="Amount" value={form.amount} onChangeText={(amount) => setForm({ ...form, amount })} keyboardType="decimal-pad" placeholder="0.00" />
          <Text style={styles.label}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {query.data?.categories.map((category) => (
              <Pressable key={category.id} onPress={() => setForm({ ...form, categoryId: category.id })} style={[styles.chip, form.categoryId === category.id && styles.chipActive]}>
                <Text style={[styles.chipText, form.categoryId === category.id && styles.chipTextActive]}>{category.name}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Field label="Merchant (optional)" value={form.merchant ?? ""} onChangeText={(merchant) => setForm({ ...form, merchant })} />
          <Button label={create.isPending ? "Saving…" : "Save expense"} onPress={submit} disabled={create.isPending} />
        </Card>
      ) : null}

      <SectionTitle>Recent spending</SectionTitle>
      {query.data?.expenses.length ? query.data.expenses.map((expense) => (
        <Card key={expense.id}>
          <View style={commonStyles.row}>
            <View style={styles.flex}>
              <Text style={styles.name}>{expense.name}</Text>
              <Text style={commonStyles.muted}>{expense.category.name} · {shortDate(expense.dueDate)}</Text>
            </View>
            <View style={styles.right}>
              <Text style={commonStyles.money}>{currency(expense.amount)}</Text>
              <Pill>{expense.kind.toLowerCase()}</Pill>
            </View>
          </View>
          <Button
            label={remove.isPending ? "Deleting…" : "Delete"}
            variant="danger"
            disabled={remove.isPending}
            onPress={() => Alert.alert("Delete expense?", expense.name, [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: () => remove.mutate(expense.id) }])}
          />
        </Card>
      )) : <Empty>No expenses yet.</Empty>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  queue: { borderColor: `${colors.warning}66` },
  queueText: { color: colors.warning, fontWeight: "700", flex: 1 },
  message: { color: colors.primary, lineHeight: 20 },
  label: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  chips: { gap: spacing.sm },
  chip: { borderColor: colors.border, borderWidth: 1, backgroundColor: colors.surfaceRaised, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 9 },
  chipActive: { backgroundColor: colors.primaryDark, borderColor: colors.primary },
  chipText: { color: colors.muted, fontWeight: "700", fontSize: 12 },
  chipTextActive: { color: colors.text },
  flex: { flex: 1 },
  right: { alignItems: "flex-end", gap: spacing.xs },
  name: { color: colors.text, fontSize: 16, fontWeight: "800" }
});
