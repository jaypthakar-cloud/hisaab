import { TripVehicle } from "@/components/trip-vehicle";
import { L } from "@/components/t";
import Link from "next/link";
import { createTranslator, type Language } from "@/lib/finance/translations";
import { word } from "@/lib/finance/words";
import { formInputClass } from "@/components/ui";
import { CheckForm, FieldError, type SaveResult } from "@/components/form-check";
import type { ContactWithCounts } from "@/lib/finance/contacts";
import { ShipmentSaveButton } from "@/components/shipment-save-button";
import type { ShipmentDetail, Truck } from "@/lib/finance/types";

const label = "mb-1 block text-base font-semibold text-slate-700";

/** One simple trip form for New shipment and Edit trip. */
export function ShipmentForm({
  action,
  canAdd = false,
  dealers,
  owners,
  trucks,
  lang,
  shipment,
  submitLabelKey,
  cancelHref,
}: {
  action: (formData: FormData) => Promise<SaveResult>;
  canAdd?: boolean;
  dealers: ContactWithCounts[];
  owners: ContactWithCounts[];
  trucks: Truck[];
  lang: Language;
  shipment?: ShipmentDetail;
  submitLabelKey: string;
  cancelHref: string;
}) {
  const { t } = createTranslator(lang);
  const rupees = (paise: number | null | undefined) =>
    paise == null ? "" : String(paise / 100);

  return (
    <CheckForm
      save={action}
      className="mt-4 space-y-4 rounded-2xl border border-slate-200 bg-white p-3 sm:p-5"
      rules={{
        dealerContactId: { required: true, select: true },
        truckOwnerContactId: { required: true, select: true },
        truckId: { required: true, select: true },
        dealerFreight: { amount: true, allowZero: true },
        diesel: { amount: true, allowZero: true },
        truckOwnerFreight: { amount: true, allowZero: true },
        referenceNumber: { maxLen: 40 },
        goodsDescription: { maxLen: 200 },
        loadingLocation: { maxLen: 120 },
        deliveryLocation: { maxLen: 120 },
      }}
    >
      <p className="font-semibold">{word("trip_required", lang)}</p>
      {shipment ? <input type="hidden" name="shipmentId" value={shipment.id} /> : null}

      <TripVehicle lang={lang} canAdd={canAdd} initialDealer={shipment?.dealerContactId}
        dealers={dealers.map(({id,name,phone,companyName}) => ({id,name,phone,companyName}))}
        initialOwner={shipment?.truckOwnerContactId} initialTruck={shipment?.truckId}
        owners={owners.map(({id,name,phone,companyName}) => ({id,name,phone,companyName}))}
        trucks={trucks.map(({id,registrationNumber,ownerContactId,ownerName}) => ({id,registrationNumber,ownerContactId,ownerName}))} />

      <p className="border-t pt-4 font-semibold">{word("trip_optional", lang)}</p>
      <div className="grid gap-4 sm:grid-cols-2">
      <label className="block">
        <span className={label}><L en="Dealer will pay you (₹)" hi="डीलर आपको देगा (₹)" gu="ડીલર તમને આપશે (₹)" /></span>
        <input
          name="dealerFreight"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          defaultValue={rupees(shipment?.dealerFreightPaise || null)}
          className={formInputClass}
        />
        <FieldError name="dealerFreight" />
      </label>

      <label className="block">
        <span className={label}><L en="You will pay the truck owner (₹)" hi="आप ट्रक मालिक को देंगे (₹)" gu="તમે ટ્રક માલિકને આપશો (₹)" /></span>
        <input
          name="truckOwnerFreight"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          defaultValue={rupees(shipment?.truckOwnerFreightPaise || null)}
          className={formInputClass}
        />
        <FieldError name="truckOwnerFreight" />
      </label>

      </div>
      <details className="space-y-4 border-y py-3">
        <summary className="cursor-pointer py-2 font-semibold text-blue-700">
          <L en="Route, goods, diesel and other details" hi="रास्ता, माल, डीज़ल और बाकी जानकारी" gu="રૂટ, માલ, ડીઝલ અને બીજી વિગતો" />
        </summary>
      <label className="block">
        <span className={label}>{t("Diesel for this trip")} (₹)</span>
        <input
          name="diesel"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          defaultValue={rupees(shipment?.dieselPaise)}
          className={formInputClass}
        />
        <FieldError name="diesel" />
      </label>

      <label className="block">
        <span className={label}>{t("Return load")}</span>
        <select name="returnLoad" defaultValue={shipment?.returnLoad ?? ""} className={formInputClass}>
          <option value="">{t("Choose (optional)")}</option>
          <option value="empty">{t("Coming back empty")}</option>
          <option value="booked">{t("Return load booked")}</option>
        </select>
        <FieldError name="returnLoad" />
      </label>

      {shipment ? (
        <label className="block">
          <span className={label}>{t("status")}</span>
          <select name="status" defaultValue={shipment.status} className={formInputClass}>
            {(["draft", "in_transit", "delivered", "completed", "cancelled"] as const).map(
              (status) => (
                <option key={status} value={status}>
                  {word(`st_${status}`, lang)}
                </option>
              ),
            )}
          </select>
          <FieldError name="status" />
        </label>
      ) : null}

      <label className="block">
        <span className={label}>{t("reference_number")}</span>
        <input
          name="referenceNumber"
          maxLength={40}
          defaultValue={shipment?.referenceNumber ?? ""}
          className={formInputClass}
        />
        <FieldError name="referenceNumber" />
      </label>

      <label className="block">
        <span className={label}>{t("goods_description")}</span>
        <input
          name="goodsDescription"
          maxLength={200}
          defaultValue={shipment?.goodsDescription ?? ""}
          className={formInputClass}
        />
        <FieldError name="goodsDescription" />
      </label>

      <label className="block">
        <span className={label}>{t("loading_location")}</span>
        <input
          name="loadingLocation"
          maxLength={120}
          defaultValue={shipment?.loadingLocation ?? ""}
          className={formInputClass}
        />
        <FieldError name="loadingLocation" />
      </label>

      <label className="block">
        <span className={label}>{t("delivery_location")}</span>
        <input
          name="deliveryLocation"
          maxLength={120}
          defaultValue={shipment?.deliveryLocation ?? ""}
          className={formInputClass}
        />
        <FieldError name="deliveryLocation" />
      </label>

      </details>
      <ShipmentSaveButton label={shipment ? t(submitLabelKey) : t("save_trip")} />

      <div>
        <Link
          href={cancelHref}
          className="inline-flex min-h-12 items-center rounded-xl border-2 border-slate-300 bg-white px-5 text-base font-semibold text-slate-800"
        >
          {t("back_to_shipments")}
        </Link>
      </div>
    </CheckForm>
  );
}

/** Keep every distinct ledger/contact ID selectable. New duplicate phone numbers
 * are resolved by the contact service; silently dropping a legacy contact here
 * can hide its linked trucks or select the wrong ledger. */
export function onePerPerson(contacts: ContactWithCounts[]): ContactWithCounts[] {
  return [...new Map(contacts.map(contact => [contact.id, contact])).values()];
}
