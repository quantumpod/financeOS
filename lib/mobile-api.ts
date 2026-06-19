export function expenseForm(body: Record<string, unknown>) {
  const formData = new FormData();
  for (const key of ["clientMutationId", "name", "categoryId", "amount", "kind", "frequency", "dueDate", "paidAt", "merchant", "notes"] as const) {
    const value = body[key];
    if (value !== undefined && value !== null) formData.set(key, String(value));
  }
  return formData;
}
