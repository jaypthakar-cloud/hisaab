import Link from "next/link";
import { cookies } from "next/headers";
import { requireContext } from "@/lib/auth/context";
import { outstandingPayables, outstandingReceivables } from "@/lib/finance/reports";
import { listTransactionsPage, paymentTotals } from "@/lib/finance/payments";
import { getLanguageFromCookie } from "@/lib/finance/translations";
import { localizedMetadata } from "@/lib/finance/metadata";
import type { OutstandingRow } from "@/lib/finance/types";
import { FlashNotice } from "@/app/finance/flash-notice";
import { type MoneyShipmentOption } from "@/components/money-form";
import { MoneyActions } from "@/components/money-actions";
import { Icon } from "@/components/icon";
import { L } from "@/components/t";
import {
  Card,
  EmptyLine,
  PageHeader,
  StatusPill,
  SummaryCard,
  TabLink,
  W,
} from "@/components/finance-ui";
import { money, signedMoney } from "@/lib/finance/amount";

export const dynamic = "force-dynamic";
export function generateMetadata() {
  return localizedMetadata("Money", "पैसे", "પૈસા");
}

const TABS = ["receivables", "payables", "received", "paid"] as const;
type Tab = (typeof TABS)[number];

function day(value: string, lang: "en" | "hi" | "gu"): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(lang === "hi" ? "hi-IN" : lang === "gu" ? "gu-IN" : "en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function MoneyPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    ok?: string;
    error?: string;
    contactId?: string;
    direction?: string;
    trip?: string;
    origin?: string;
  }>;
}) {
  const ctx = await requireContext();
  const cookieStore = await cookies();
  const lang = getLanguageFromCookie(cookieStore.get("app_language")?.value);
  const params = await searchParams;
  const tab: Tab = TABS.includes(params.tab as Tab) ? (params.tab as Tab) : "receivables";

  const [receivables, payables, transactions, totals] = await Promise.all([
    outstandingReceivables(ctx, { allRows: true }),
    outstandingPayables(ctx, { allRows: true }),
    listTransactionsPage(ctx, { limit: 50, direction: tab === "paid" ? "money_out" : "money_in" }),
    paymentTotals(ctx),
  ]);

  const receivablePaise = receivables.reduce((sum, r) => sum + r.outstandingPaise, 0);
  const payablePaise = payables.reduce((sum, r) => sum + r.outstandingPaise, 0);
  const receivedPaise = totals.receivedPaise;
  const paidPaise = totals.paidPaise;

  const prefillContactId =
    params.contactId &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.contactId)
      ? params.contactId
      : undefined;
  const prefillDirection =
    params.direction === "money_out" ? "money_out" : params.direction === "money_in" ? "money_in" : undefined;

  const option = (r: OutstandingRow): MoneyShipmentOption => ({
    id: r.shipmentId, name: r.contactName, referenceNumber: r.referenceNumber,
    outstandingPaise: r.outstandingPaise, contactId: r.contactId,
  });
  const matches = (r: OutstandingRow) => (!prefillContactId || r.contactId === prefillContactId) &&
    (!params.trip || r.shipmentId === params.trip);
  const scoped = Boolean(params.trip || prefillContactId);
  const choices = (rows: OutstandingRow[]) => rows.filter(matches).map(option);
  const matching = choices(prefillDirection === "money_in" ? receivables : payables);
  const unavailable = scoped && !matching.length;
  const toReceive = scoped && !unavailable && prefillDirection === "money_in" ? matching : receivables.map(option);
  const toPay = scoped && !unavailable && prefillDirection === "money_out" ? matching : payables.map(option);
  const defaultInId = scoped && !unavailable && prefillDirection === "money_in" && matching.length === 1 ? matching[0].id : undefined;
  const defaultOutId = scoped && !unavailable && prefillDirection === "money_out" && matching.length === 1 ? matching[0].id : undefined;
  const origin = params.origin === "home" ? "home" : params.origin === "person" && prefillContactId ? "person" :
    params.origin === "trip" && params.trip && !unavailable ? "trip" : "money";
  const returnTo = origin === "home" ? "/finance" : origin === "person" ? `/finance/people/${prefillContactId}` :
    origin === "trip" ? `/finance/shipments/${params.trip}` : undefined;
  const actionHref = (id: string) =>
    `/finance/money?tab=${tab}&trip=${id}&direction=${tab === "payables" ? "money_out" : "money_in"}`;

  const rows = tab === "receivables" ? receivables : tab === "payables" ? payables : [];

  return (
    <div className="flex flex-col gap-5">
      <FlashNotice ok={params.ok} error={params.error} />
      {unavailable && <p role="alert" className="rounded-xl bg-amber-50 p-4">
        <L en="No matching open balance. Check the trip before recording money." hi="मिलता हुआ बकाया नहीं है। पैसे दर्ज करने से पहले भाड़ा जाँचें।" gu="મેળ ખાતી બાકી રકમ નથી. પૈસા નોંધતા પહેલાં ટ્રિપ તપાસો." />
      </p>}
      <PageHeader
        titleKey="money_title"
        subKey="money_sub"
        actions={ctx.canWrite &&
          <MoneyActions origin={origin} returnTo={returnTo} scoped={scoped && !unavailable} key={`${prefillContactId}-${params.trip}-${prefillDirection}-${defaultInId}-${defaultOutId}-${params.ok}-${params.error}`}
            toReceive={toReceive}
            toPay={toPay}
            initialOpen={unavailable ? null :
              prefillDirection === "money_out"
                ? "out"
                : prefillDirection === "money_in"
                  ? "in"
                  : null
            }
            defaultInId={defaultInId}
            defaultOutId={defaultOutId}
          />
        }
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard
          labelKey="money_received"
          value={`₹${money(receivedPaise)}`}
          hint={<W k="all_dates" />}
          icon="arrowDown"
          tone="green"
        />
        <SummaryCard
          labelKey="money_paid"
          value={`₹${money(paidPaise)}`}
          hint={<W k="all_dates" />}
          icon="arrowUp"
          tone="red"
        />
        <SummaryCard
          labelKey="pending_receivables"
          value={`₹${money(receivablePaise)}`}
          hint={<W k="owed_to_you" />}
          icon="document"
          tone="green"
        />
        <SummaryCard
          labelKey="pending_payables"
          value={`₹${money(payablePaise)}`}
          hint={<W k="you_owe" />}
          icon="document"
          tone="red"
        />
      </section>

      <Card className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <p className="text-base text-[#64748B]">
            <W k="outstanding_balance" />
          </p>
          <p className="tabular text-[30px] font-bold text-[#0F172A]">
            {signedMoney(receivablePaise - payablePaise)}
          </p>
        </div>
        <p className="text-base text-[#64748B]">
          <W k="net_hint" />
        </p>
      </Card>

      <Card className="overflow-hidden">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 border-b border-[#E2E8F0] px-4 py-4 sm:px-5">
          {TABS.map((t) => (
            <TabLink key={t} href={`/finance/money?tab=${t}`} active={tab === t}>
              <W k={t} />
            </TabLink>
          ))}
        </div>

        {(tab === "received" || tab === "paid") ? (
          transactions.items.length === 0 ? (
            <div className="px-5">
              <EmptyLine k="empty_transactions" />
            </div>
          ) : (
            <ul className="divide-y divide-[#F1F5F9] px-4 sm:px-5">
              {transactions.items
                .filter((t) => t.direction === (tab === "received" ? "money_in" : "money_out"))
                .map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="break-words text-base font-semibold text-[#0F172A]">
                        {t.contactName || <W k="no_party" />} {t.amountPaise === 0 && <W k="zero_entry" />}
                      </p>
                      <p className="text-[15px] text-[#64748B]">
                        {day(t.paymentDate, lang)} · {t.shipmentReference || (
                          <L en="No trip" hi="कोई भाड़ा नहीं" gu="કોઈ ભાડું નહીં" />
                        )}
                      </p>
                    </div>
                    <p
                      className={`tabular shrink-0 text-base font-bold ${
                        t.direction === "money_in" ? "text-[#047857]" : "text-[#B91C1C]"
                      }`}
                    >
                      ₹{money(t.amountPaise)}
                    </p>
                  </li>
                ))}
            </ul>
          )
        ) : rows.length === 0 ? (
          <div className="px-5">
            <EmptyLine k={tab === "receivables" ? "empty_receivables" : "empty_payables"} />
          </div>
        ) : (
          <>
            <table className="hidden w-full lg:table">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-left">
                  {["party", "shipment", "date", "amount", tab === "payables" ? "paid" : "received", "balance", "status", "action"].map(
                    (k) => (
                      <th key={k} className="px-4 py-3 text-base font-semibold text-[#64748B]">
                        <W k={k} />
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.shipmentId} className="border-b border-[#F1F5F9] last:border-0">
                    <td className="px-4 py-3 text-base font-semibold text-[#0F172A]">
                      {r.contactName}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-base text-[#334155]">{r.referenceNumber}</p>
                      {r.dieselPaise != null ? (
                        <p className="text-[15px] text-[#64748B]">
                          <W k="diesel_word" /> ₹{money(r.dieselPaise)}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-base text-[#64748B]">{day(r.shipmentDate, lang)}</td>
                    <td className="tabular px-4 py-3 text-base text-[#334155]">
                      ₹{money(r.agreedPaise)}
                    </td>
                    <td className="tabular px-4 py-3 text-base text-[#047857]">
                      ₹{money(r.settledPaise)}
                    </td>
                    <td
                      className={`tabular px-4 py-3 text-base font-semibold ${
                        tab === "receivables" ? "text-[#047857]" : "text-[#B91C1C]"
                      }`}
                    >
                      ₹{money(r.outstandingPaise)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status="pending" />
                    </td>
                    <td className="px-4 py-3">
                      <Link href={actionHref(r.shipmentId)} className="text-base font-semibold text-[#1D4ED8]">
                        <W k={tab === "receivables" ? "record_receipt" : "record_payment"} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="divide-y divide-[#F1F5F9] px-4 lg:hidden">
              {rows.map((r) => (
                <li key={r.shipmentId} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words text-base font-semibold text-[#0F172A]">
                        {r.contactName}
                      </p>
                      <p className="text-[15px] text-[#64748B]">
                        {r.referenceNumber} · {day(r.shipmentDate, lang)}
                      </p>
                      {r.dieselPaise != null ? (
                        <p className="text-[15px] text-[#64748B]">
                          <W k="diesel_word" /> ₹{money(r.dieselPaise)}
                        </p>
                      ) : null}
                    </div>
                    <StatusPill status="pending" />
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-[#64748B]">
                    <span>
                      <W k="amount" /> ₹{money(r.agreedPaise)}
                    </span>
                    <span>
                      <W k={tab === "payables" ? "paid" : "received"} /> ₹{money(r.settledPaise)}
                    </span>
                    <span
                      className={`font-semibold ${
                        tab === "receivables" ? "text-[#047857]" : "text-[#B91C1C]"
                      }`}
                    >
                      <W k="balance" /> ₹{money(r.outstandingPaise)}
                    </span>
                  </div>
                  <Link href={actionHref(r.shipmentId)} className="inline-block py-3 font-semibold text-blue-700">
                    <W k={tab === "receivables" ? "record_receipt" : "record_payment"} />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}

        {rows.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] px-4 py-3 text-base text-[#64748B] sm:px-5">
          <span>
            <W k="showing" /> {rows.length} <W k="of_word" /> {rows.length}
          </span>
          <span>
            <W k="pending_total" />{" "}
            <span className="font-semibold text-[#0F172A]">
              ₹{money(tab === "payables" ? payablePaise : receivablePaise)}
            </span>
          </span>
        </div>)}
      </Card>


    </div>
  );
}
