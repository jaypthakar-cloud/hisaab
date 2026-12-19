import { L } from "@/components/t";

export default function Loading() {
  return <div role="status" className="space-y-4">
    <p className="font-semibold text-blue-700"><L en="Loading…" hi="खुल रहा है…" gu="ખૂલી રહ્યું છે…" /></p>
    <div className="grid grid-cols-2 gap-3 motion-safe:animate-pulse" aria-hidden="true">
      <div className="h-28 rounded-xl bg-slate-200" />
      <div className="h-28 rounded-xl bg-slate-200" />
      <div className="col-span-2 h-48 rounded-xl bg-slate-200" />
    </div>
  </div>;
}
