import Link from "next/link";
import { btnPrimary, btnSecondary } from "@/lib/finance/ui-classes";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { requireContext } from "@/lib/auth/context";
import { getShipment } from "@/lib/finance/shipments";
import { searchContacts } from "@/lib/finance/contacts";
import { searchTrucks } from "@/lib/finance/trucks";
import { createTranslator, getLanguageFromCookie } from "@/lib/finance/translations";
import { PageHeader, StatusPill, W } from "@/components/finance-ui";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { money, signedMoney, tripProfitPaise } from "@/lib/finance/amount";
import { FlashNotice } from "../../flash-notice";
import { updateShipmentAction } from "../../data-actions";
import { localizedMetadata } from "@/lib/finance/metadata";
import { ShipmentForm, onePerPerson } from "../shipment-form";

export const dynamic = "force-dynamic";
export function generateMetadata() {
  return localizedMetadata("Trip", "ट्रिप", "ટ્રિપ");
}

export default async function EditShipmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string; ok?: string; error?: string }>;
}) {
  const [{ id }, ctx, cookieStore, query] = await Promise.all([
    params,
    requireContext(),
    cookies(),
    searchParams,
  ]);
  const lang = getLanguageFromCookie(cookieStore.get("app_language")?.value);

  let shipment;
  try {
    shipment = await getShipment(ctx, id);
  } catch {
    notFound();
  }

  if ((query.edit !== "1" && !query.error) || !ctx.canWrite) {
    const { t } = createTranslator(lang);
    const trip = shipment;
    const b = trip.balance;
    const profit = tripProfitPaise(trip);
    const href = `/finance/shipments/${trip.id}`;
    const sides = [
      { name: trip.dealerName, freight: trip.dealerFreightPaise, settled: b.dealerReceivedPaise,
        due: b.dealerOutstandingPaise, receive: true },
      { name: trip.truckOwnerName, freight: trip.truckOwnerFreightPaise, settled: b.truckOwnerPaidPaise,
        due: b.truckOwnerOutstandingPaise, receive: false },
    ];
    return (
      <div className="space-y-5">
        <FlashNotice ok={query.ok} error={query.error} />
        <Link className="text-blue-700 underline" href="/finance/shipments"><W k="back_to_shipments" /></Link>
        <header className="flex flex-wrap items-center gap-4">
          <h1 className="text-2xl font-bold"><W k="shipment" /> {trip.referenceNumber}</h1>
          <StatusPill status={trip.status} />
          {ctx.canWrite && <Link className={btnSecondary} href={href + "?edit=1"}><W k="edit" /></Link>}
        </header>
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
          <p className="text-xl font-semibold">{trip.loadingLocation || "—"} → {trip.deliveryLocation || "—"}</p>
          <p>{trip.shipmentDate} · {trip.truckRegistration} · {trip.goodsDescription || "—"}</p>
          {trip.returnLoad && <p>{t(trip.returnLoad === "empty" ? "Coming back empty" : "Return load booked")}</p>}
          {trip.dieselPaise != null && <p><W k="diesel_word" /> ₹{money(trip.dieselPaise)}</p>}
          {profit != null && <p className="font-semibold"><W k="trip_profit" /> {signedMoney(profit)}</p>}
        </section>
        <div className="grid gap-4 md:grid-cols-2">
          {sides.map(side => (
            <section key={String(side.receive)} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-xl font-semibold"><Link className="text-blue-700 underline" href={`/finance/people/${side.receive ? trip.dealerContactId : trip.truckOwnerContactId}`}>{side.name}</Link></h2>
              <p>{t(side.receive ? "Dealer freight (₹)" : "Truck owner freight (₹)")} {side.freight ? money(side.freight) : "—"}</p>
              <p><W k={side.receive ? "received" : "paid"} /> ₹{money(side.settled)}</p>
              {trip.status !== "cancelled" && side.freight > 0 && (
                <p className={side.receive ? "text-xl font-bold text-emerald-700" : "text-xl font-bold text-red-700"}>
                  <W k={side.receive ? "to_receive" : "to_pay"} /> ₹{money(side.due)}
                </p>
              )}
              {ctx.canWrite && trip.status !== "cancelled" && side.due > 0 && (
                <Link className={btnPrimary} href={`/finance/money?origin=trip&trip=${trip.id}&direction=${side.receive ? "money_in" : "money_out"}&tab=${side.receive ? "receivables" : "payables"}`}>
                  <W k={side.receive ? "record_receipt" : "record_payment"} />
                </Link>
              )}
            </section>
          ))}
        </div>
        <WhatsAppButton kind="trip" companyName={ctx.orgName} reference={trip.referenceNumber}
          toGetPaise={b.dealerOutstandingPaise} toPayPaise={b.truckOwnerOutstandingPaise} />
      </div>
    );
  }

  const [dealerRows, ownerRows, trucks] = await Promise.all([
    searchContacts(ctx, { role: "dealer", limit: 100 }),
    searchContacts(ctx, { role: "truck_owner", limit: 100 }),
    searchTrucks(ctx, { limit: 200 }),
  ]);

  const dealers = onePerPerson(dealerRows);
  const owners = onePerPerson(ownerRows);

  // The saved dealer, owner or truck must stay selectable even if it is not in
  // the first 100 rows of its list.
  if (!dealers.some((dealer) => dealer.id === shipment.dealerContactId)) {
    dealers.unshift({
      ...({} as (typeof dealers)[number]),
      id: shipment.dealerContactId,
      name: shipment.dealerName,
      phone: shipment.dealerPhone,
    });
  }
  if (!owners.some((owner) => owner.id === shipment.truckOwnerContactId)) {
    owners.unshift({
      ...({} as (typeof owners)[number]),
      id: shipment.truckOwnerContactId,
      name: shipment.truckOwnerName,
      phone: shipment.truckOwnerPhone,
    });
  }
  if (!trucks.some((truck) => truck.id === shipment.truckId)) {
    trucks.unshift({
      ...({} as (typeof trucks)[number]),
      id: shipment.truckId,
      registrationNumber: shipment.truckRegistration,
      ownerContactId: shipment.truckOwnerContactId,
      ownerName: shipment.truckOwnerName,
    });
  }

  const profit = tripProfitPaise(shipment);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader titleKey="edit_trip_title" subKey="edit_trip_sub" />
      <div className="w-full lg:w-auto">
        <WhatsAppButton
          kind="trip"
          companyName={ctx.orgName}
          reference={shipment.referenceNumber}
          toGetPaise={shipment.balance.dealerOutstandingPaise}
          toPayPaise={shipment.balance.truckOwnerOutstandingPaise}
        />
      </div>
      {profit != null || shipment.dieselPaise != null ? (
        <div className="rounded-2xl border-2 border-slate-200 bg-white p-4">
          {profit != null ? (
            <p className={`text-xl font-bold ${profit < 0 ? "text-[#B91C1C]" : "text-[#047857]"}`}>
              <W k="trip_profit" /> {signedMoney(profit)}
            </p>
          ) : null}
          {shipment.dieselPaise != null ? (
            <p className="mt-1 text-base text-[#334155]">
              <W k="diesel_word" /> ₹{money(shipment.dieselPaise)}
            </p>
          ) : null}
        </div>
      ) : null}
      <FlashNotice ok={query?.ok} error={query?.error} />
      <ShipmentForm
        action={updateShipmentAction}
        canAdd={ctx.canWrite}
        dealers={dealers}
        owners={owners}
        trucks={trucks}
        lang={lang}
        shipment={shipment}
        submitLabelKey="save_trip"
        cancelHref="/finance/shipments"
      />
    </div>
  );
}
