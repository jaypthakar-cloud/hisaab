"use client";

/**
 * Small form checker for every data entry form.
 *
 * On submit it reads the form, checks the rules and, when something is
 * missing or wrong, stops the submit and shows a sentence in the language on
 * the screen under each bad field. Everything the user typed stays.
 */

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { parseRupeeInput } from "@/lib/finance/amount-input";
import { useLangText } from "@/components/t";

export interface FieldRule {
  /** Empty is not allowed. */
  required?: boolean;
  /** A dropdown must have a chosen value. */
  select?: boolean;
  /** Rupees: a number above zero. */
  amount?: boolean;
  /** When zero is a valid amount (e.g. an agreed freight not yet known). */
  allowZero?: boolean;
  /** At least 10 digits. */
  phone?: boolean;
  /** Must be a date when filled. */
  date?: boolean;
  /** Longest allowed text. */
  maxLen?: number;
}

export type RuleSet = Record<string, FieldRule>;

const ErrorContext = createContext<{
  errors: Record<string, string>;
  pending: boolean;
  text: (en: string, hi: string, gu: string) => string;
} | null>(null);

function days(value: string): number {
  return value.replace(/\D/g, "").length;
}

export type SaveResult = { error: string } | { href: string };

export function CheckForm({
  action,
  save,
  recoveryHref,
  rules = {},
  className,
  children,
}: {
  action?: (formData: FormData) => void | Promise<void>;
  /** A structured save keeps the actual form mounted on server rejection. */
  save?: (formData: FormData) => Promise<SaveResult>;
  recoveryHref?: string;
  rules?: RuleSet;
  className?: string;
  children: ReactNode;
}) {
  const text = useLangText();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const locked = useRef(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const router = useRouter();
  async function saveKeepingDraft(data: FormData) {
    if (!save || locked.current) return;
    locked.current = true;
    setPending(true);
    setSaveError("");
    try {
      const result = await save(data);
      if ("error" in result) {
        setSaveError(result.error);
        requestAnimationFrame(() => errorRef.current?.scrollIntoView({ block: "center" }));
        locked.current = false;
        setPending(false);
      } else {
        setSaved(true);
        router.replace(result.href);
      }
    } catch {
      // A lost connection can occur AFTER a write. Do not encourage a second write.
      setSaveError(text("Could not confirm the save. Check your trips or money records before trying again.", "सेव की पुष्टि नहीं हुई। फिर कोशिश करने से पहले अपने भाड़े या लेनदेन देखें।", "સેવ થયાની ખાતરી થઈ નથી. ફરી પ્રયાસ પહેલાં તમારા ભાડા અથવા લેવડદેવડ તપાસો."));
      setUncertain(true);
      requestAnimationFrame(() => errorRef.current?.scrollIntoView({ block: "center" }));
      setPending(false);
    }
  }

  const check = (data: FormData, form: HTMLFormElement): Record<string, string> => {
    const found: Record<string, string> = {};
    for (const [name, rule] of Object.entries(rules)) {
      const raw = data.get(name);
      const value = typeof raw === "string" ? raw.trim() : "";
      const input = form.elements.namedItem(name);
      if (rule.amount && input instanceof HTMLInputElement && input.validity.badInput) {
        found[name] = text("Enter a valid amount in rupees.", "रुपये में सही रकम डालें।", "રૂપિયામાં સાચી રકમ દાખલ કરો.");
        continue;
      }
      if (rule.required && value === "") {
        found[name] = rule.select
          ? text("Choose one option.", "एक विकल्प चुनें।", "એક વિકલ્પ પસંદ કરો.")
          : text("Fill this field.", "यह जानकारी भरें।", "આ માહિતી ભરો.");
        continue;
      }
      if (value === "") continue;
      const paise = rule.amount ? parseRupeeInput(value) : null;
      if (rule.amount && (paise === null || (!rule.allowZero && paise === 0))) {
        found[name] = text("Enter a valid amount in rupees (up to 2 decimal places).", "रुपये में सही रकम डालें (दशमलव के बाद अधिकतम 2 अंक)।", "રૂપિયામાં સાચી રકમ દાખલ કરો (દશાંશ પછી વધુમાં વધુ 2 અંક).");
      } else if (rule.phone && days(value) < 10) {
        found[name] = text(
          "Enter a phone number with at least 10 digits.",
          "कम से कम 10 अंकों का फोन नंबर डालें।",
          "ઓછામાં ઓછા 10 અંકનો ફોન નંબર દાખલ કરો.",
        );
      } else if (rule.date && Number.isNaN(new Date(value).getTime())) {
        found[name] = text("Choose a date.", "तारीख चुनें।", "તારીખ પસંદ કરો.");
      } else if (rule.maxLen && value.length > rule.maxLen) {
        found[name] = text("This is too long.", "यह बहुत लंबा है।", "આ ખૂબ લાંબું છે.");
      }
    }
    return found;
  };

  return (
    <ErrorContext.Provider value={{ errors, text, pending }}>
      <form
        noValidate
        action={action}
        method={save ? "post" : undefined}
        data-broker-draft={save ? "" : undefined}
        className={className}
        onSubmit={(event) => {
          const data = new FormData(event.currentTarget);
          if (save && locked.current) { event.preventDefault(); return; }
          const found = check(data, event.currentTarget);
          const names = Object.keys(found);
          setErrors(found);
          if (names.length > 0) {
            event.preventDefault();
            const first = event.currentTarget.querySelector<HTMLElement>(
              `[name="${names[0]}"]`,
            );
            if (first?.closest("details")) first.closest("details")!.open = true;
            first?.focus();
            first?.scrollIntoView({ block: "center", behavior: "smooth" });
          } else if (save) {
            event.preventDefault();
            void saveKeepingDraft(data);
          }
        }}
      >
        {saved && <p role="status" className="rounded-xl bg-green-50 p-3 font-semibold text-green-800">{text("Saved. Opening your record…", "सेव हो गया। रिकॉर्ड खोल रहे हैं…", "સેવ થઈ ગયું. નોંધ ખોલી રહ્યા છીએ…")}</p>}
        {saveError && <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-3">
          <p ref={errorRef} role="alert" className="font-semibold text-red-800">{saveError}</p>
          {uncertain && recoveryHref && <Link href={recoveryHref} className="inline-flex min-h-11 items-center rounded-lg bg-white px-3 font-semibold text-blue-800 underline">{text("Check saved records", "सेव हुए रिकॉर्ड देखें", "સેવ થયેલી નોંધ તપાસો")}</Link>}
        </div>}
        {save ? <fieldset className="contents" disabled={pending || uncertain} aria-busy={pending}>{children}</fieldset> : children}
        {saveError && <p role="status" className="text-sm text-slate-700">{text("Your entered details are still here.", "आपकी भरी जानकारी अभी भी यहाँ है।", "તમે ભરેલી વિગતો હજી અહીં છે.")}</p>}
      </form>
    </ErrorContext.Provider>
  );
}

export function useSavePending() {
  return useContext(ErrorContext)?.pending ?? false;
}

/** The message under one field. Renders nothing when the field is fine. */
export function FieldError({ name }: { name: string }) {
  const context = useContext(ErrorContext);
  const message = context?.errors[name];
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-base font-semibold text-[#B91C1C]">
      {message}
    </p>
  );
}
