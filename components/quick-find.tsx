"use client";
import Form from "next/form";
import { useLangText } from "@/components/t";
import { W } from "@/components/finance-ui";
import { btnPrimary } from "@/lib/finance/ui-classes";

export function QuickFind({ initial = "" }: { initial?: string }) {
  const text = useLangText();
  const label = text("Name, company, phone, truck or trip", "नाम, कंपनी, फोन, ट्रक या ट्रिप", "નામ, કંપની, ફોન, ટ્રક કે ટ્રિપ");
  return <Form action="/finance/find" role="search" className="flex gap-2">
    <input key={initial} type="search" name="q" required maxLength={100} defaultValue={initial}
      placeholder={label} aria-label={label} enterKeyHint="search"
      className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-3 text-base focus:ring-2 focus:ring-blue-600" />
    <button className={btnPrimary} type="submit"><W k="search" /></button>
  </Form>;
}
