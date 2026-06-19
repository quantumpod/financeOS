type PaymentOverdueEmailProps = {
  organizationName: string;
  paymentName: string;
  amount: string;
  dueDate: string;
};

export function PaymentOverdueEmail({ organizationName, paymentName, amount, dueDate }: PaymentOverdueEmailProps) {
  return (
    <main style={{ fontFamily: "Inter, Arial, sans-serif", color: "#0f172a", padding: 24 }}>
      <h1 style={{ fontSize: 22 }}>Payment alert for {organizationName}</h1>
      <p>{paymentName} is overdue.</p>
      <p>
        Amount: <strong>{amount}</strong>
        <br />
        Due date: <strong>{dueDate}</strong>
      </p>
    </main>
  );
}
