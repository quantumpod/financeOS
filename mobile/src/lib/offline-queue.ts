import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ExpensePayload } from "@/lib/types";

const key = "financeos.pending-expenses.v1";

export type PendingExpense = ExpensePayload & { queueId: string; queuedAt: string };

export async function getPendingExpenses(): Promise<PendingExpense[]> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as PendingExpense[];
  } catch {
    await AsyncStorage.removeItem(key);
    return [];
  }
}

export async function queueExpense(payload: ExpensePayload) {
  const current = await getPendingExpenses();
  const item: PendingExpense = { ...payload, queueId: `${Date.now()}-${Math.random()}`, queuedAt: new Date().toISOString() };
  await AsyncStorage.setItem(key, JSON.stringify([...current, item]));
  return item;
}

export async function flushPendingExpenses(send: (payload: ExpensePayload) => Promise<unknown>) {
  const pending = await getPendingExpenses();
  const remaining: PendingExpense[] = [];
  let synced = 0;
  for (const item of pending) {
    const payload: ExpensePayload = {
      clientMutationId: item.clientMutationId,
      name: item.name,
      categoryId: item.categoryId,
      amount: item.amount,
      kind: item.kind,
      frequency: item.frequency,
      dueDate: item.dueDate,
      merchant: item.merchant,
      notes: item.notes
    };
    try {
      await send(payload);
      synced += 1;
    } catch {
      remaining.push(item);
    }
  }
  await AsyncStorage.setItem(key, JSON.stringify(remaining));
  return { synced, remaining: remaining.length };
}
