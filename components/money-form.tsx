"use client";


import { parseRupeeInput } from "@/lib/finance/amount-input";
import { money } from "@/lib/finance/amount";
import { useRef, useState } from "react";

import { useLangText } from "@/components/t";
import { CheckForm, FieldError, useSavePending, type SaveResult } from "@/components/form-check";
import { todayIso } from "@/lib/format";

export interface MoneyShipmentOption {
  id: string;
  referenceNumber: string;
  name: string;
  outstandingPaise: number;
  contactId?: string;
}

export function MoneyForm({
  origin = "money", scoped = false,
  direction,
  shipments,
  action,
  tone,
  defaultShipmentId,
}: {
  origin?: string;
  scoped?: boolean;
  direction: "money_in" | "money_out";
  shipments: MoneyShipmentOption[];
  action: (formData: FormData) => Promise<SaveResult>;
  tone: "in" | "out";
  defaultShipmentId?: string;
}) {
  const text = useLangText();
  const [trip, setTrip] = useState(defaultShipmentId ?? "");
  const [amount, setAmount] = useState("");
  const selected = shipments.find(s => s.id === trip);
  const paise = amount.trim() ? parseRupeeInput(amount) : 0;
  const remaining = selected && paise !== null ? selected.outstandingPaise - paise : null;
  const key = useRef<string | null>(null);
  async function savePayment(data: FormData) {
    // Create only on a real user submission, so SSR and hydration agree.
    if (!key.current) key.current = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
    data.set("idempotencyKey", key.current);
    return action(data);
  }

  const field = "mt-1 min-h-[48px] w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900";
  const label = "flex flex-col gap-1 text-base font-semibold text-slate-800";

  return (
    <CheckForm
      save={savePayment}
      recoveryHref={trip ? "/finance/shipments/" + trip : "/finance/money"}
      className="broker-payment flex flex-col gap-3"
      rules={{
        shipmentId: { required: scoped, select: true },
        amount: { required: true, amount: true },
        paymentDate: { date: true },
      }}
    >
      <input type="hidden" name="origin" value={origin} />
      <input type="hidden" name="direction" value={direction} />

      <label className={label}>
        {text("Shipment", "भाड़ा", "ભાડું")}
        <select name="shipmentId" value={trip} onChange={e => { setTrip(e.target.value); setAmount(""); }} className={field}>
          <option value="" disabled={scoped}>
            {scoped ? text("Choose trip", "ट्रिप चुनें", "ટ્રિપ પસંદ કરો") : text("No trip · cash only", "बिना भाड़े के · सिर्फ़ लेनदेन", "ટ્રિપ વગર · માત્ર લેવડદેવડ")}
          </option>
          {shipments.map((shipment) => (
            <option key={shipment.id} value={shipment.id}>
              {shipment.referenceNumber} · {shipment.name} · ₹{money(shipment.outstandingPaise)}{" "}
              {text("due", "बाकी", "બાકી")}
            </option>
          ))}
        </select>
        {!selected && !scoped && <span className="text-sm font-normal text-slate-600">{text("Choose a trip to reduce its balance. Without a trip, only the money total changes.", "बकाया घटाने के लिए भाड़ा चुनें। बिना भाड़े के केवल लेनदेन का कुल बदलेगा।", "બાકી રકમ ઘટાડવા ટ્રિપ પસંદ કરો. ટ્રિપ વગર માત્ર લેવડદેવડનું કુલ બદલાશે.")}</span>}
        <FieldError name="shipmentId" />
      </label>

      <label className={label}>
        {text("Amount (₹)", "राशि (₹)", "રકમ (₹)")}
        <input
          name="amount"
          type="text" required
          inputMode="decimal"
          value={amount} onChange={e => setAmount(e.target.value)}
          className={field}
        />
        <FieldError name="amount" />
      </label>

      {selected && remaining !== null && (
        <div className="rounded-xl bg-slate-50 p-3">
          <div className="broker-percent flex flex-wrap gap-2">
            {[80,90,100].map(percent => (
              <button type="button" key={percent} className="min-h-11 rounded-lg border border-blue-200 bg-white px-3 font-semibold text-blue-800"
                onClick={() => setAmount(String(Math.round(selected.outstandingPaise * percent / 100) / 100))}>
                <strong>{percent}%</strong> <span>₹{money(Math.round(selected.outstandingPaise * percent / 100))}</span>
              </button>
            ))}
          </div>
          <p aria-live="polite" className={remaining < 0 ? "mt-2 text-red-700" : "mt-2 font-semibold"}>
            {remaining < 0 ? text("Above balance by", "बकाया से ज़्यादा", "બાકી કરતાં વધુ") :
              text("Remaining after entry", "दर्ज करने के बाद बाकी", "નોંધ પછી બાકી")} ₹{money(Math.abs(remaining))}
          </p>
        </div>
      )}
      <details className="rounded-xl border border-slate-200 p-3">
      <summary className="cursor-pointer py-1 font-semibold text-blue-700">{text("Date and notes (optional)", "तारीख और नोट (वैकल्पिक)", "તારીખ અને નોંધ (વૈકલ્પિક)")}</summary>
      <label className={label}>
        {text("Payment date", "भुगतान तारीख", "ચુકવણી તારીખ")}
        <input name="paymentDate" type="date" defaultValue={todayIso()} className={field} />
        <FieldError name="paymentDate" />
      </label>

      <label className={label}>
        {text("Notes", "नोट", "નોંધ")}
        <input name="notes" maxLength={1000} className={field} />
      </label>

      </details>
      <SavePayment direction={direction} tone={tone} blocked={remaining !== null && remaining < 0} />
    </CheckForm>
  );
}

function SavePayment({direction,tone,blocked}: {direction:string; tone:string; blocked:boolean}) {
  const pending = useSavePending();
  const text = useLangText();
  return (
    <button
        type="submit" disabled={blocked || pending}
        className={`broker-save disabled:opacity-50 min-h-[52px] rounded-lg px-4 text-lg font-bold text-white ${
          tone === "in" ? "bg-blue-700 hover:bg-blue-800" : "bg-red-700 hover:bg-red-800"
        }`}
      >
        {pending ? text("Saving…","सहेज रहे हैं…","સાચવી રહ્યા છીએ…") : direction === "money_in" ? text("Record receipt", "मिले पैसे दर्ज करें", "મળેલા પૈસા નોંધો") : text("Record payment", "भुगतान दर्ज करें", "ચુકવણી નોંધો")}
      </button>
  );
}
