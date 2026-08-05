"use client";

import { useField, useFormikContext } from "formik";
import type { ReactNode } from "react";
import { FilterPicker, type PickerOption } from "@/components/ui/filter-picker";
import { Label, TextInput } from "@/components/ui/input";
import { ValidationSummary } from "@/components/ui/states";
import { cn } from "@/lib/cn";

/**
 * Formik adapters for the console's controls.
 *
 * Only one of the six dialogs uses plain `<input name>` — the rest are custom
 * pickers and segmented controls — so these adapters are where the real work
 * of the Formik conversion lives.
 */

function FieldError({ children }: { children: ReactNode }) {
  return (
    <p className="text-danger-soft mt-[6px] mb-0 text-[11.5px] leading-[1.45]">
      {children}
    </p>
  );
}

export function TextField({
  name,
  label,
  hint,
  placeholder,
  mono = false,
  type = "text",
  autoComplete,
  className,
  inputClassName,
}: {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  placeholder?: string;
  mono?: boolean;
  type?: string;
  autoComplete?: string;
  className?: string;
  inputClassName?: string;
}) {
  const [field, meta] = useField<string>(name);
  const invalid = Boolean(meta.touched && meta.error);
  const id = `field-${name}`;

  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <TextInput
        id={id}
        {...field}
        type={type}
        mono={mono}
        invalid={invalid}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={inputClassName}
      />
      {invalid ? (
        <FieldError>{meta.error}</FieldError>
      ) : hint ? (
        <p className="text-ink-5 mt-[7px] mb-0 text-[11.5px] leading-[1.5]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function PickerField({
  name,
  label,
  options,
  filterPlaceholder,
  emptyMessage,
  hint,
  onSelect,
  maxHeightClassName,
  monoLabel = false,
  className = "mb-[18px]",
}: {
  name: string;
  label: string;
  options: readonly PickerOption[];
  filterPlaceholder: string;
  emptyMessage: string;
  hint?: ReactNode;
  /**
   * Runs after the field is set, for a choice that also determines another
   * field — picking an image tag fills in its digest. Doing it here rather
   * than in an effect keeps the write in the event handler, which is what
   * `react-hooks/set-state-in-effect` requires.
   */
  onSelect?: (value: string) => void;
  maxHeightClassName?: string;
  monoLabel?: boolean;
  className?: string;
}) {
  const [field, meta, helpers] = useField<string>(name);
  const invalid = Boolean(meta.touched && meta.error);

  return (
    <div className={className}>
      <Label>{label}</Label>
      <FilterPicker
        ariaLabel={label}
        value={field.value}
        onChange={(value) => {
          void helpers.setValue(value);
          // `false` = do not revalidate on touch. Formik's `setTouched`
          // validates against the values in state, which in this same handler
          // are still the ones from *before* `setValue` — so revalidating here
          // flashes "should not be empty" on the field just filled in, until
          // the next interaction clears it. `setValue` has already validated
          // with the new value.
          void helpers.setTouched(true, false);
          onSelect?.(value);
        }}
        options={options}
        filterPlaceholder={filterPlaceholder}
        emptyMessage={emptyMessage}
        maxHeightClassName={maxHeightClassName}
        monoLabel={monoLabel}
      />
      {invalid ? (
        <FieldError>{meta.error}</FieldError>
      ) : hint ? (
        <p className="text-ink-5 mt-[7px] mb-0 text-[11.5px] leading-[1.5]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export interface RadioOption {
  value: string;
  label: string;
  /** Colour for the leading swatch. */
  dot?: string;
}

export function RadioGroupField({
  name,
  label,
  options,
  className = "mb-[18px]",
}: {
  name: string;
  label: string;
  options: readonly RadioOption[];
  className?: string;
}) {
  const [field, meta, helpers] = useField<string>(name);
  const invalid = Boolean(meta.touched && meta.error);

  return (
    <div className={className}>
      <Label>{label}</Label>
      <div role="radiogroup" aria-label={label} className="flex gap-2">
        {options.map((option) => {
          const selected = field.value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                void helpers.setValue(option.value);
                // See PickerField: touching with validation on would check the
                // pre-update values and briefly show this field's own error.
                void helpers.setTouched(true, false);
              }}
              className={cn(
                "flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-field)] border py-[11px] text-[13px] font-semibold transition-colors",
                selected
                  ? "border-accent/50 bg-accent/14 text-ink"
                  : "text-ink-3 border-white/10 bg-white/4 hover:bg-white/8",
              )}
            >
              {option.dot ? (
                <span
                  aria-hidden
                  className="size-2 rounded-[2px]"
                  style={{ background: option.dot }}
                />
              ) : null}
              {option.label}
            </button>
          );
        })}
      </div>
      {invalid ? <FieldError>{meta.error}</FieldError> : null}
    </div>
  );
}

/** Form-level status set from a server rejection. */
export interface FormStatus {
  form?: string[];
}

/**
 * The single error panel each form ends with: server messages that named no
 * field, plus any touched field errors, matching the design's one-panel
 * treatment.
 */
export function FormErrors() {
  const { errors, touched, status } = useFormikContext<
    Record<string, unknown>
  >();

  const lines = [
    ...((status as FormStatus | undefined)?.form ?? []),
    ...Object.entries(errors)
      .filter(([key]) => (touched as Record<string, boolean>)[key])
      .map(([, message]) => String(message)),
  ];

  return <ValidationSummary messages={lines} />;
}
