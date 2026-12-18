import { inputClasses } from "@/components/forms/FormField";
import { formatUsPhone } from "@/lib/format-phone";

function Label({ label, required }: { label: string; required?: boolean }) {
  return (
    <span className="block text-sm font-medium text-brand-charcoal">
      {label}
      {required && (
        <span aria-hidden="true" className="text-brand-purple">
          {"\u00A0"}
          *
        </span>
      )}
    </span>
  );
}

export function TextField({
  id,
  label,
  value,
  onChange,
  required,
  type = "text",
  placeholder,
  min,
  max,
  describedBy,
  personName,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  describedBy?: string;
  /** A person's name: at least NAME_MIN_LETTERS letters; only letters, hyphens, apostrophes and spaces. */
  personName?: boolean;
}) {
  const problem = personName ? nameProblem(value) : null;
  const hintId = `${id}-name-hint`;
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 pb-1">
        <label htmlFor={id}>
          <Label label={label} required={required} />
        </label>
        {personName ? (
          // Updates as they type, on the label line so the box stays level
          // with the boxes beside it. Empty until they start typing.
          <span id={hintId} aria-live="polite" className="text-xs font-medium text-red-700">
            {problem?.hint ?? ""}
          </span>
        ) : null}
      </div>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        placeholder={placeholder}
        min={min}
        max={max}
        aria-describedby={[describedBy, problem ? hintId : ""].filter(Boolean).join(" ") || undefined}
        aria-invalid={problem ? true : undefined}
        // The browser refuses the submit and shows this message on the box
        // while it is set; an empty box is left to `required`.
        ref={personName ? (el) => el?.setCustomValidity(problem?.message ?? "") : undefined}
        className={`mt-auto ${inputClasses}`}
      />
    </div>
  );
}

/** Letters in any alphabet, so names like José or Zoë count in full. */
export function countLetters(value: string): number {
  return (value.match(/\p{L}/gu) || []).length;
}

// Two, so short real names like Al, Jo, Li and Ng still go through.
export const NAME_MIN_LETTERS = 2;

// Anything other than a letter (any alphabet, accents included), a hyphen,
// an apostrophe or a space -- so no periods, commas, digits or other symbols.
// Both apostrophes count: phones turn ' into ’ as people type (O’Brien).
// Spaces stay allowed because the full-name boxes need them ("Mary Smith").
const NAME_DISALLOWED = /[^\p{L}\p{M} '’-]/u;

/**
 * What is wrong with a typed name, as a short live hint for the label line
 * and a full sentence for the browser's submit message. null when it is fine
 * or still empty (an empty box is left to `required`).
 */
export function nameProblem(value: string): { hint: string; message: string } | null {
  if (!value.trim()) return null;
  if (NAME_DISALLOWED.test(value)) {
    return {
      hint: "Letters, hyphens and apostrophes only",
      message: "Names can only use letters, hyphens, apostrophes and spaces. Please remove any periods, commas, numbers or other symbols.",
    };
  }
  const missing = NAME_MIN_LETTERS - countLetters(value);
  if (missing <= 0) return null;
  const letters = `${missing} more letter${missing === 1 ? "" : "s"}`;
  return {
    hint: `${letters} needed`,
    message: `Add ${letters}. A name needs at least ${NAME_MIN_LETTERS} letters.`,
  };
}

const PHONE_PATTERN = "\\(\\d{3}\\) \\d{3}-\\d{4}";
// Accepts N/A, n/a, NA -- what people actually type when a phone number
// doesn't apply to them.
const NA_PATTERN = "[Nn]/?[Aa]";

export function PhoneField({
  id,
  label,
  value,
  onChange,
  required,
  allowNA,
  describedBy,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  allowNA?: boolean;
  describedBy?: string;
}) {
  return (
    <div className="flex h-full flex-col">
      <label htmlFor={id} className="pb-1">
        <Label label={label} required={required} />
      </label>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        value={value}
        // formatUsPhone strips every non-digit, so on an allowNA field it
        // would silently eat "N/A" as the applicant typed it. Letters mean
        // they're not entering a number, so pass the text straight through.
        onChange={(e) => {
          const raw = e.target.value;
          onChange(allowNA && /[a-zA-Z]/.test(raw) ? raw : formatUsPhone(raw));
        }}
        required={required}
        placeholder={allowNA ? "(555) 123-4567 or N/A" : "(555) 123-4567"}
        pattern={allowNA ? `(${PHONE_PATTERN})|(${NA_PATTERN})` : PHONE_PATTERN}
        title={
          allowNA
            ? "Phone number in the format (555) 123-4567, or N/A"
            : "Phone number in the format (555) 123-4567"
        }
        maxLength={14}
        aria-describedby={describedBy}
        className={`mt-auto ${inputClasses}`}
      />
    </div>
  );
}

export function TextAreaField({
  id,
  label,
  value,
  onChange,
  required,
  rows = 3,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={id}>
        <Label label={label} required={required} />
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        placeholder={placeholder}
        className={`mt-1 ${inputClasses}`}
      />
    </div>
  );
}

export function RadioGroupField({
  name,
  label,
  value,
  onChange,
  options,
  required,
}: {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  required?: boolean;
}) {
  return (
    <fieldset>
      <Label label={label} required={required} />
      <div className="mt-2 flex flex-wrap gap-4">
        {options.map((option) => (
          <label key={option} className="flex items-center gap-2 text-sm text-brand-charcoal">
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={(e) => onChange(e.target.value)}
              required={required}
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function YesNoField({
  name,
  label,
  value,
  onChange,
  required,
  options = ["Yes", "No"],
}: {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  options?: string[];
}) {
  return (
    <RadioGroupField name={name} label={label} value={value} onChange={onChange} options={options} required={required} />
  );
}

export function CheckboxGroupField({
  label,
  values,
  onChange,
  options,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  options: string[];
}) {
  function toggle(option: string) {
    onChange(values.includes(option) ? values.filter((v) => v !== option) : [...values, option]);
  }
  return (
    <fieldset>
      <Label label={label} />
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <label key={option} className="flex items-center gap-2 text-sm text-brand-charcoal">
            <input type="checkbox" checked={values.includes(option)} onChange={() => toggle(option)} />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="border-b border-brand-soft-blue/60 pb-2 font-heading text-xl font-semibold text-brand-deep-blue">
      {children}
    </h2>
  );
}
