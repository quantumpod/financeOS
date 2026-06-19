-- Optional hard database boundary for PostgreSQL deployments.
-- Set the tenant for a request with: select set_config('app.current_organization_id', '<organization-id>', true);

do $$
declare
  tenant_table text;
begin
  foreach tenant_table in array array[
    'Membership',
    'Subscription',
    'IncomeSource',
    'EmploymentIncome',
    'Paycheck',
    'OfficeClient',
    'OfficeSchedule',
    'OfficeRevenue',
    'Expense',
    'Budget',
    'CreditCard',
    'CreditCardTransaction',
    'CreditCardPayment',
    'Loan',
    'LoanPayment',
    'BankAccount',
    'BankTransaction',
    'PlaidConnection',
    'AccountTransfer',
    'TaxRecord',
    'TaxEstimate',
    'Document',
    'DocumentExtraction',
    'AIConversation',
    'AIMessage',
    'AIRecommendation',
    'FinancialGoal',
    'FinancialForecastScenario',
    'DebtStrategy',
    'Report',
    'ExportJob',
    'Notification',
    'AuditLog',
    'FeatureFlag'
  ]
  loop
    execute format('alter table %I enable row level security', tenant_table);
    execute format('drop policy if exists %I on %I', tenant_table || '_tenant_isolation', tenant_table);
    execute format(
      'create policy %I on %I using ("organizationId" = current_setting(''app.current_organization_id'', true)) with check ("organizationId" = current_setting(''app.current_organization_id'', true))',
      tenant_table || '_tenant_isolation',
      tenant_table
    );
  end loop;
end $$;
