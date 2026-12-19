"use client";

import { useState } from "react";
import { FieldError } from "@/components/form-check";
import { createTranslator, type Language } from "@/lib/finance/translations";
import { formInputClass } from "@/components/ui";
import type { Truck } from "@/lib/finance/types";

export function TripVehicle({owners,trucks,lang,initialOwner,initialTruck}: {
  owners: {id:string; name:string; phone:string | null}[];
  trucks: Pick<Truck,"id"|"ownerContactId"|"registrationNumber"|"ownerName">[];
  lang: Language;
  initialOwner?: string;
  initialTruck?: string;
}) {
  const [owner,setOwner] = useState(initialOwner ?? "");
  const [truck,setTruck] = useState(initialTruck ?? "");
  const { t } = createTranslator(lang);
  const label = "mb-1 block text-base font-semibold text-slate-700";
  return <div className="grid gap-4 sm:grid-cols-2">
      <label className="block">
        <span className={label}>{t("truck_owner")}</span>
        <select
          name="truckOwnerContactId"
          value={owner} onChange={event => {
            const id = event.target.value;
            setOwner(id);
            const matches = trucks.filter(t => t.ownerContactId === id);
            setTruck(matches.length === 1 ? matches[0].id : "");
          }}
          className={formInputClass}
        >
          <option value="">
            {t("truck_owner")}
          </option>
          {owner && !owners.some(o => o.id === owner) && (
            <option value={owner}>{trucks.find(t => t.id === truck)?.ownerName || t("truck_owner")}</option>
          )}
          {owners.map((owner) => (
            <option key={owner.id} value={owner.id}>
              {owner.name} · {owner.phone}
            </option>
          ))}
        </select>
        <FieldError name="truckOwnerContactId" />
      </label>

      <label className="block">
        <span className={label}>{t("truck")}</span>
        <select name="truckId" value={truck} onChange={event => {
          const next = trucks.find(t => t.id === event.target.value);
          setTruck(event.target.value);
          if (next?.ownerContactId) setOwner(next.ownerContactId);
        }} className={formInputClass}>
          <option value="" disabled>
            {t("truck")}
          </option>
          {trucks.filter(t => !owner || !t.ownerContactId || t.ownerContactId === owner).map((truck) => (
            <option key={truck.id} value={truck.id}>
              {truck.registrationNumber} · {truck.ownerName ?? ""}
            </option>
          ))}
        </select>
        <FieldError name="truckId" />
      </label>


  </div>;
}
