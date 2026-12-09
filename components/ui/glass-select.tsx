"use client";
import * as React from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { cn } from "@/lib/utils";

// Tiesioginis <select> pakaitalas: priima tuos pačius <option> vaikus ir onChange(e) su e.target.value,
// bet rodo shadcn/ui stiklinį meniu. Tuščia reikšmė ("") palaikoma (Radix jos neleidžia, todėl keičiama vidine žyme).
const EMPTY = "__empty";
type Opt = { value: string; label: React.ReactNode };

function collect(children: React.ReactNode, out: Opt[] = []): Opt[] {
  React.Children.forEach(children, (ch) => {
    if (!React.isValidElement(ch)) return;
    const el = ch as React.ReactElement<{ value?: string | number; children?: React.ReactNode }>;
    if (el.type === "option") out.push({ value: String(el.props.value ?? ""), label: el.props.children });
    else if (el.props.children) collect(el.props.children, out);
  });
  return out;
}

type Props = {
  value: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
  children: React.ReactNode;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
};

export function GlassSelect({ value, onChange, className, children, disabled, id, ...rest }: Props) {
  const opts = collect(children);
  const set = (v: string) => {
    const real = v === EMPTY ? "" : v;
    onChange?.({ target: { value: real }, currentTarget: { value: real } } as unknown as React.ChangeEvent<HTMLSelectElement>);
  };
  // pašaliname senas <select> klases (fonas/rėmelis), paliekame dydžio klases
  const keep = (className ?? "").split(/\s+/).filter((c) => /^(max-w|min-w|w-|flex-1|shrink|grow)/.test(c)).join(" ");
  return (
    <Select value={value === "" ? EMPTY : value} onValueChange={set} disabled={disabled}>
      <SelectTrigger id={id} aria-label={rest["aria-label"]} className={cn("min-w-[8rem]", keep)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {opts.map((o) => (
          <SelectItem key={o.value || EMPTY} value={o.value === "" ? EMPTY : o.value}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
