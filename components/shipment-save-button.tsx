"use client";
import type { ReactNode } from "react";
import { useSavePending } from "@/components/form-check";
import { useLangText } from "@/components/t";

export function ShipmentSaveButton({ label }: { label: ReactNode }) {
  const pending = useSavePending();
  const text = useLangText();
  return <button type="submit" disabled={pending} className="min-h-14 w-full rounded-xl bg-blue-700 px-5 text-lg font-semibold text-white shadow-sm hover:bg-blue-800 disabled:opacity-60">
    {pending ? text("Saving…", "सेव हो रहा है…", "સેવ થઈ રહ્યું છે…") : label}
  </button>;
}
