import type { ChangeEvent, FocusEvent } from "react";
import { faCircleExclamation } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/icon";

type FieldElement = HTMLInputElement | HTMLTextAreaElement;

type FormFieldProps = {
  id: string;
  name: string;
  label: string;
  error?: string;
  /** Ids of other descriptions (the message counter); the error id is appended when there is an error. */
  describedBy?: string;
  invalid: boolean;
  /** A textarea instead of an input. */
  multiline?: boolean;
  type?: "text" | "email";
  value: string;
  onChange: (event: ChangeEvent<FieldElement>) => void;
  onBlur?: (event: FocusEvent<FieldElement>) => void;
  required?: boolean;
  autoComplete?: string;
  placeholder?: string;
};

const CONTROL_CLASS_NAME =
  "w-full border bg-field px-6 text-[1rem]/6 text-fg transition-[color,background-color,border-color] duration-150 placeholder:text-muted";

/** A labelled text field (design-system → Text input / textarea): label above, control, error below. No state. */
export function FormField({
  id,
  name,
  label,
  error,
  describedBy,
  invalid,
  multiline = false,
  type = "text",
  ...inputProps
}: FormFieldProps) {
  const errorId = `${id}-error`;
  const descriptionIds = [describedBy, error ? errorId : undefined].filter(Boolean).join(" ") || undefined;
  const borderClassName = invalid ? "border-danger" : "border-line-strong";
  const sharedProps = {
    id,
    name,
    "aria-invalid": invalid || undefined,
    "aria-describedby": descriptionIds,
    ...inputProps,
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[0.875rem]/5 font-semibold text-fg">
        {label}
      </label>
      {multiline ? (
        <textarea
          {...sharedProps}
          className={`${CONTROL_CLASS_NAME} min-h-28 resize-y rounded-[20px] py-4 ${borderClassName}`}
        />
      ) : (
        <input {...sharedProps} type={type} className={`${CONTROL_CLASS_NAME} h-14 rounded-full ${borderClassName}`} />
      )}
      {error ? (
        <p id={errorId} className="flex items-start gap-2 text-[0.875rem]/5 text-danger">
          <Icon icon={faCircleExclamation} className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
