"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckForm, FieldError } from "@/components/form-check";
import { useLangText } from "@/components/t";
import { formInputClass } from "@/components/ui";
import { AddPersonForm, SaveFields } from "@/app/finance/people/add-person";
import { saveTripTruckAction } from "@/app/finance/data-actions";
import { createTranslator, type Language } from "@/lib/finance/translations";
import type { ContactRole, Truck } from "@/lib/finance/types";

type Person = { id: string; name: string; phone: string | null; companyName?: string | null };
type Vehicle = Pick<Truck, "id" | "ownerContactId" | "registrationNumber" | "ownerName">;
type Choice = ContactRole | "truck";

function include<T extends { id: string }>(rows: T[], item: T) {
  return [item, ...rows.filter(row => row.id !== item.id)];
}

export function TripVehicle({ dealers, owners, trucks, lang, initialDealer, initialOwner, initialTruck, canAdd = false }: {
  dealers?: Person[];
  owners: Person[];
  trucks: Vehicle[];
  lang: Language;
  initialDealer?: string;
  initialOwner?: string;
  initialTruck?: string;
  canAdd?: boolean;
}) {
  const [dealer, setDealer] = useState(initialDealer ?? "");
  const [owner, setOwner] = useState(initialOwner ?? "");
  const [truck, setTruck] = useState(initialTruck ?? "");
  const [people, setPeople] = useState<(Person & { roles: ContactRole[] })[]>([]);
  const [addedTrucks, setAddedTrucks] = useState<Vehicle[]>([]);
  const [dealerQuery, setDealerQuery] = useState("");
  const [ownerQuery, setOwnerQuery] = useState("");
  const [dealerMatches, setDealerMatches] = useState<Person[]>([]);
  const [ownerMatches, setOwnerMatches] = useState<Person[]>([]);
  const [foundPeople, setFoundPeople] = useState<(Person & { roles: ContactRole[] })[]>([]);
  const [linkedTrucks, setLinkedTrucks] = useState<Vehicle[]>([]);
  const [lookupError, setLookupError] = useState(false);
  const [adding, setAdding] = useState<Choice | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [registration, setRegistration] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const { t } = createTranslator(lang);
  const text = useLangText();
  const titles = {
    dealer: text("Add dealer", "डीलर जोड़ें", "ડીલર ઉમેરો"),
    truck_owner: text("Add owner", "मालिक जोड़ें", "માલિક ઉમેરો"),
    truck: text("Add truck", "ट्रक जोड़ें", "ટ્રક ઉમેરો"),
  };
  const allTrucks = [...new Map([...trucks, ...linkedTrucks, ...addedTrucks].map(row => [row.id, row])).values()];
  const ownerTrucks = allTrucks.filter(row => !owner || row.ownerContactId === owner);
  function options(role: ContactRole, rows: Person[]) {
    const added = [...new Map([...foundPeople, ...people].filter(person => person.roles.includes(role)).map(person => [person.id, person])).values()];
    return [...added, ...rows.filter(row => !added.some(a => a.id === row.id))];
  }
  const allOwners = options("truck_owner", owners);
  const ownerName = allOwners.find(row => row.id === owner)?.name ?? allTrucks.find(row => row.id === truck)?.ownerName;

  // Native dropdowns remain simple for small businesses. Search the entire
  // broker directory (not just the first page) when a name or number is typed.
  useEffect(() => {
    const query = dealerQuery.trim();
    if (!query) { setDealerMatches([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/finance/contacts?role=dealer&limit=50&q=" + encodeURIComponent(query), { signal: controller.signal });
        if (!res.ok) throw new Error();
        const data = await res.json() as { items: Person[] };
        if (!controller.signal.aborted) { setDealerMatches(data.items); setLookupError(false); }
      } catch { if (!controller.signal.aborted) setLookupError(true); }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [dealerQuery]);
  useEffect(() => {
    const query = ownerQuery.trim();
    if (!query) { setOwnerMatches([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/finance/contacts?role=truck_owner&limit=50&q=" + encodeURIComponent(query), { signal: controller.signal });
        if (!res.ok) throw new Error();
        const data = await res.json() as { items: Person[] };
        if (!controller.signal.aborted) { setOwnerMatches(data.items); setLookupError(false); }
      } catch { if (!controller.signal.aborted) setLookupError(true); }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [ownerQuery]);
  useEffect(() => {
    if (!owner) return;
    const controller = new AbortController();
    fetch("/api/finance/trucks?limit=200&ownerContactId=" + encodeURIComponent(owner), { signal: controller.signal })
      .then(async res => { if (!res.ok) throw new Error(); return await res.json() as Vehicle[]; })
      .then(rows => { if (!controller.signal.aborted) setLinkedTrucks(old => [...new Map([...old, ...rows].map(row => [row.id, row])).values()]); })
      .catch(() => { if (!controller.signal.aborted) setLookupError(true); });
    return () => controller.abort();
  }, [owner]);

  function remember(person: Person, role: ContactRole) {
    setFoundPeople(rows => {
      const prior = rows.find(row => row.id === person.id);
      return include(rows, { ...person, roles: Array.from(new Set([...(prior?.roles ?? []), role])) });
    });
  }
  function searchPicker(kind: ContactRole, query: string, change: (q: string) => void, matches: Person[]) {
    const placeholder = text("Search name, company or phone", "नाम, कंपनी या फोन खोजें", "નામ, કંપની કે ફોન શોધો");
    const choose = (person: Person) => {
      remember(person, kind);
      if (kind === "dealer") setDealer(person.id); else selectOwner(person.id);
      setNotice("");
      change("");
    };
    return <div className="mb-2">
      <input aria-label={kind === "dealer" ? text("Find dealer", "डीलर खोजें", "ડીલર શોધો") : text("Find owner", "मालिक खोजें", "માલિક શોધો")}
        type="search" value={query} onChange={e => { if (kind === "dealer") setDealerMatches([]); else setOwnerMatches([]); change(e.target.value); }} placeholder={placeholder}
        className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-base" />
      {query.trim() && <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white">
        {matches.map(person => <button key={person.id} type="button" onClick={() => choose(person)} className="block min-h-11 w-full border-b border-slate-100 px-3 py-2 text-left">
          {person.name}{person.companyName ? " · " + person.companyName : ""}{person.phone ? " · " + person.phone : ""}
        </button>)}
        {matches.length === 0 && <p className="p-2 text-sm text-slate-600">{text("Search results will appear here.", "खोज के परिणाम यहाँ दिखेंगे।", "શોધનાં પરિણામો અહીં દેખાશે.")}</p>}
      </div>}
    </div>;
  }

  useEffect(() => {
    const node = dialog.current;
    if (!node || !adding) return;
    node.showModal();
    node.querySelector<HTMLInputElement>('input:not([type="hidden"])')?.focus();
    return () => node.close();
  }, [adding]);

  function selectOwner(id: string) {
    setOwner(id);
    const matches = allTrucks.filter(row => row.ownerContactId === id);
    setTruck(matches.some(row => row.id === truck) ? truck : matches.length === 1 ? matches[0].id : "");
  }

  function confirmed(name: string) {
    setNotice(name + " · " + text("Saved", "सेव हो गया", "સેવ થઈ ગયું"));
    setAdding(null);
  }

  async function saveTruck(data: FormData) {
    setError("");
    try {
      const result = await saveTripTruckAction(data);
      if ("error" in result) return setError(result.error);
      setAddedTrucks(rows => include(rows, { ...result, ownerName }));
      setTruck(result.id);
      confirmed(result.registrationNumber);
    } catch {
      setError(text("Could not confirm save. Check Trucks.", "सेव की पुष्टि नहीं हुई। ट्रक देखें।", "સેવ થયાની ખાતરી થઈ નથી. ટ્રક જુઓ."));
    }
  }

  function heading(kind: Choice, field: string, title: string) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <label className="text-base font-semibold text-slate-700" htmlFor={field}>{title}</label>
        {canAdd && (kind !== "truck" || owner) && (
          <button type="button" aria-haspopup="dialog" className="min-h-11 font-semibold text-blue-700"
            onClick={() => { setNotice(""); setError(""); setRegistration(""); setAdding(kind); }}>
            <span aria-hidden="true">+ </span>{titles[kind]}
          </button>
        )}
      </div>
    );
  }

  function option(person: Person) {
    return <option key={person.id} value={person.id}>{person.name}{person.companyName && person.companyName !== person.name ? " · " + person.companyName : ""}{person.phone ? " · " + person.phone : ""}</option>;
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {lookupError && <p role="status" className="text-sm text-amber-800 sm:col-span-2">{text("Search unavailable. Try again or choose an existing entry.", "खोज उपलब्ध नहीं है। फिर कोशिश करें या सूची से चुनें।", "શોધ ઉપલબ્ધ નથી. ફરી પ્રયાસ કરો અથવા યાદીમાંથી પસંદ કરો.")}</p>}
      {notice && <p role="status" className="break-words font-semibold text-green-800 sm:col-span-2">✓ {notice}</p>}
      {dealers && <div className="min-w-0 sm:col-span-2">
        {heading("dealer", "dealerContactId", t("dealer"))}
        {dealers.length >= 8 && searchPicker("dealer", dealerQuery, setDealerQuery, dealerMatches)}
        <select id="dealerContactId" name="dealerContactId" className={formInputClass} value={dealer}
          onChange={e => { setDealer(e.target.value); setNotice(""); }}>
          <option value="" disabled>{t("dealer")}</option>
          {options("dealer", dealers).map(option)}
        </select>
        {!dealer && <FieldError name="dealerContactId" />}
      </div>}
      <div className="min-w-0">
        {heading("truck_owner", "truckOwnerContactId", t("truck_owner"))}
        {allOwners.length >= 8 && searchPicker("truck_owner", ownerQuery, setOwnerQuery, ownerMatches)}
        <select id="truckOwnerContactId" name="truckOwnerContactId" value={owner}
          onChange={e => { selectOwner(e.target.value); setNotice(""); }} className={formInputClass}>
          <option value="">{t("truck_owner")}</option>
          {owner && !allOwners.some(row => row.id === owner) && <option value={owner}>{ownerName || t("truck_owner")}</option>}
          {allOwners.map(option)}
        </select>
        {!owner && <FieldError name="truckOwnerContactId" />}
      </div>
      <div className="min-w-0">
        {heading("truck", "truckId", t("truck"))}
        <select id="truckId" name="truckId" value={truck} className={formInputClass} onChange={e => {
          const next = allTrucks.find(row => row.id === e.target.value);
          setNotice("");
          setTruck(e.target.value);
          if (next) setOwner(next.ownerContactId);
        }}>
          <option value="" disabled>{owner && !ownerTrucks.length ? text("No trucks yet", "अभी कोई ट्रक नहीं", "હજુ કોઈ ટ્રક નથી") : t("truck")}</option>
          {ownerTrucks.map(row => <option key={row.id} value={row.id}>
            {row.registrationNumber}{row.ownerName ? " · " + row.ownerName : ""}
          </option>)}
        </select>
        {!truck && <FieldError name="truckId" />}
      </div>

      {/* Keep the contact form outside the shipment form, including React submit events. */}
      {adding && createPortal(
        <dialog ref={dialog} aria-label={titles[adding]} onSubmit={event => event.stopPropagation()}
          onCancel={event => {
            event.preventDefault();
            if (!dialog.current?.querySelector("fieldset:disabled")) setAdding(null);
          }}
          className="m-auto max-h-[90dvh] w-[min(32rem,94vw)] overflow-y-auto rounded-2xl bg-white p-0 backdrop:bg-slate-900/50">
          {adding === "truck" ? (
            <CheckForm action={saveTruck} rules={{ registrationNumber: { required: true } }} className="p-4">
              <SaveFields close={() => setAdding(null)}>
                <legend className="mb-2 font-bold">{titles.truck} · {ownerName}</legend>
                <input type="hidden" name="ownerContactId" value={owner} />
                <label>{text("Truck number", "ट्रक नंबर", "ટ્રક નંબર")}
                  <input className={formInputClass} name="registrationNumber" value={registration} onChange={e => setRegistration(e.target.value)} maxLength={24} required />
                </label>
                <FieldError name="registrationNumber" />
                {error && <p role="alert" className="text-red-700">{error}</p>}
              </SaveFields>
            </CheckForm>
          ) : (
            <AddPersonForm only={adding} onCancel={() => setAdding(null)} onSaved={person => {
              setPeople(rows => include(rows, person));
              if (adding === "dealer") setDealer(person.id);
              else selectOwner(person.id);
              confirmed(person.name);
            }} />
          )}
        </dialog>, document.body
      )}
    </div>
  );
}
