"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

type PaymentMethodValue = "CASH" | "CHECK" | "DIRECT_DEPOSIT";

type PaymentDeductionFieldsProps = {
  idPrefix: string;
  defaultPaymentMethod: PaymentMethodValue;
  defaults: {
    federalIncomeTaxRate: number;
    socialSecurityTaxRate: number;
    medicareTaxRate: number;
    californiaStateIncomeTaxRate: number;
    californiaStateDiTaxRate: number;
    otherDeductions: number;
  };
};

const deductionNames = [
  "federalIncomeTaxRate",
  "socialSecurityTaxRate",
  "medicareTaxRate",
  "californiaStateIncomeTaxRate",
  "californiaStateDiTaxRate",
  "otherDeductions"
] as const;

export function PaymentDeductionFields({ idPrefix, defaultPaymentMethod, defaults }: PaymentDeductionFieldsProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodValue>(defaultPaymentMethod);
  const isCash = paymentMethod === "CASH";

  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-payment-method`}>Payment method</Label>
        <Select
          id={`${idPrefix}-payment-method`}
          name="paymentMethod"
          value={paymentMethod}
          onChange={(event) => setPaymentMethod(event.target.value as PaymentMethodValue)}
        >
          <option value="CASH">Cash</option>
          <option value="CHECK">Check</option>
          <option value="DIRECT_DEPOSIT">Direct deposit</option>
        </Select>
      </div>

      {isCash ? (
        deductionNames.map((name) => <input key={name} type="hidden" name={name} value="0" />)
      ) : (
        <>
          <fieldset className="grid gap-4">
            <legend className="text-sm font-medium">Statutory deductions</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor={`${idPrefix}-federal`}>Federal Income (%)</Label>
                <Input id={`${idPrefix}-federal`} name="federalIncomeTaxRate" type="number" min="0" max="100" step="0.01" defaultValue={defaults.federalIncomeTaxRate} required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor={`${idPrefix}-social-security`}>Social Security (%)</Label>
                <Input id={`${idPrefix}-social-security`} name="socialSecurityTaxRate" type="number" min="0" max="100" step="0.01" defaultValue={defaults.socialSecurityTaxRate} required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor={`${idPrefix}-medicare`}>Medicare (%)</Label>
                <Input id={`${idPrefix}-medicare`} name="medicareTaxRate" type="number" min="0" max="100" step="0.01" defaultValue={defaults.medicareTaxRate} required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor={`${idPrefix}-california-state-income`}>California State Income (%)</Label>
                <Input id={`${idPrefix}-california-state-income`} name="californiaStateIncomeTaxRate" type="number" min="0" max="100" step="0.01" defaultValue={defaults.californiaStateIncomeTaxRate} required />
              </div>
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor={`${idPrefix}-california-state-di`}>California State DI (%)</Label>
                <Input id={`${idPrefix}-california-state-di`} name="californiaStateDiTaxRate" type="number" min="0" max="100" step="0.01" defaultValue={defaults.californiaStateDiTaxRate} required />
              </div>
            </div>
          </fieldset>
          <div className="grid gap-2">
            <Label htmlFor={`${idPrefix}-other-deductions`}>Other deductions/check</Label>
            <Input id={`${idPrefix}-other-deductions`} name="otherDeductions" type="number" min="0" step="0.01" defaultValue={defaults.otherDeductions} required />
          </div>
        </>
      )}
    </>
  );
}
