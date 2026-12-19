import Link from "next/link";
import { QuickFind } from "@/components/quick-find";
import { L } from "@/components/t";
import { W, StatusPill } from "@/components/finance-ui";
import { requireContext } from "@/lib/auth/context";
import { searchContacts } from "@/lib/finance/contacts";
import { listShipments } from "@/lib/finance/shipments";
import { money } from "@/lib/finance/amount";

export default async function Find({ searchParams }: { searchParams: Promise<{q?: string}> }) {
  const [ctx, params] = await Promise.all([requireContext(), searchParams]);
  const q = typeof params.q === "string" ? params.q.trim().slice(0,100) : "";
  const [people, trips] = q ? await Promise.all([
    searchContacts(ctx,{q,limit:21}), listShipments(ctx,{q,limit:21})
  ]) : [[],[]] as const;
  const card = "block space-y-1 rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-600";
  return <div className="space-y-4">
    <Link className="font-semibold text-blue-700" href="/finance">← <W k="nav_dashboard" /></Link>
    <QuickFind initial={q} />
    {!people.length && !trips.length && <p><L en="No matches. Try fewer letters or the last four digits." hi="कोई मेल नहीं मिला। कम अक्षर या आखिरी चार अंक डालें।" gu="મેળ મળ્યો નથી. ઓછા અક્ષર અથવા છેલ્લા ચાર અંક લખો." /></p>}
    {(people.length > 20 || trips.length > 20) && <p><L en="Showing up to 20 per section. Type more to narrow results." hi="हर भाग में 20 तक नतीजे हैं। और अक्षर डालें।" gu="દરેક વિભાગમાં 20 સુધી પરિણામ છે. વધુ અક્ષર લખો." /></p>}
    {people.length > 0 && <h2 className="text-xl font-bold"><W k="nav_people" /></h2>}
    {people.slice(0,20).map(p => <Link key={p.id} className={card} href={`/finance/people/${p.id}`}>
      <strong className="text-blue-700">{p.name} ›</strong><p>{[p.companyName,p.phone].filter(Boolean).join(" · ")}</p>
    </Link>)}
    {trips.length > 0 && <h2 className="text-xl font-bold"><W k="nav_shipments" /></h2>}
    {trips.slice(0,20).map(s => <Link key={s.id} className={card} href={`/finance/shipments/${s.id}`}>
      <strong className="text-blue-700">{s.referenceNumber} · {s.truckRegistration} ›</strong>
      <p>{s.dealerName} · {s.truckOwnerName}</p>
      <p>{s.shipmentDate} · {s.loadingLocation || "—"} → {s.deliveryLocation || "—"}</p>
      <StatusPill status={s.status} />
      {s.status !== "cancelled" && <div className="flex flex-wrap gap-4 font-semibold">
        <span className="text-emerald-700"><W k="to_receive" /> ₹{money(s.balance.dealerOutstandingPaise)}</span>
        <span className="text-red-700"><W k="to_pay" /> ₹{money(s.balance.truckOwnerOutstandingPaise)}</span>
      </div>}
    </Link>)}
  </div>;
}
