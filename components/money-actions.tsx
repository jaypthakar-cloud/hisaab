"use client";

/** Use the same direction-specific dialog on phones and desktop. */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MoneyForm, type MoneyShipmentOption } from "@/components/money-form";
import { Icon } from "@/components/icon";
import { Sheet, W } from "@/components/finance-ui";
import { btnPrimary, btnSecondary } from "@/lib/finance/ui-classes";
import { recordPaymentAction } from "@/app/finance/data-actions";

export function MoneyActions({
  origin, returnTo, scoped,
  toReceive,
  toPay,
  initialOpen = null,
  defaultInId,
  defaultOutId,
}: {
  origin: string;
  returnTo?: string;
  scoped: boolean;
  toReceive: MoneyShipmentOption[];
  toPay: MoneyShipmentOption[];
  initialOpen?: "in" | "out" | null;
  defaultInId?: string;
  defaultOutId?: string;
}) {
  const [open, setOpen] = useState<"in" | "out" | null>(initialOpen);

  const router = useRouter();
  function close() {
    setOpen(null);
    if (initialOpen) {
      router.replace(returnTo ?? (initialOpen === "out" ? "/finance/money?tab=payables" : "/finance/money"), { scroll: false });
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={scoped && toPay.length === 0} onClick={() => setOpen("out")} className={btnSecondary + " disabled:opacity-50"}>
          <Icon name="arrowUp" size={18} />
          <W k="record_payment" />
        </button>
        <button type="button" disabled={scoped && toReceive.length === 0} onClick={() => setOpen("in")} className={btnPrimary + " disabled:opacity-50"}>
          <Icon name="arrowDown" size={18} />
          <W k="record_receipt" />
        </button>
      </div>

      {open === "out" ? (
        <Sheet titleKey="money_paid" onClose={close}>
          <MoneyForm origin={origin} scoped={scoped}
            direction="money_out"
            shipments={toPay}
            action={recordPaymentAction}
            tone="out"
            defaultShipmentId={defaultOutId}
          />
        </Sheet>
      ) : null}

      {open === "in" ? (
        <Sheet titleKey="money_received" onClose={close}>
          <MoneyForm origin={origin} scoped={scoped}
            direction="money_in"
            shipments={toReceive}
            action={recordPaymentAction}
            tone="in"
            defaultShipmentId={defaultInId}
          />
        </Sheet>
      ) : null}
    </>
  );
}
