import { CircleAlert } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";

type FieldProps = { label: string; hint?: ReactNode; error?: string };

/** Wires label, hint and error to the control once, so no form can forget to. */
function useField({ hint, error }: Pick<FieldProps, "hint" | "error">) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return {
    id,
    control: {
      id,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": describedBy || undefined,
    },
  };
}

function Frame({
  id,
  label,
  hint,
  error,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-bold">
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="-mt-0.5 mb-2 text-[0.95rem] text-muted">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[0.95rem] font-medium text-lost-deep">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({ label, hint, error, ...input }: FieldProps & ComponentProps<"input">) {
  const { id, control } = useField({ hint, error });
  return (
    <Frame {...{ id, label, hint, error }}>
      <input {...input} {...control} className="field" />
    </Frame>
  );
}

export function TextArea({
  label,
  hint,
  error,
  ...input
}: FieldProps & ComponentProps<"textarea">) {
  const { id, control } = useField({ hint, error });
  return (
    <Frame {...{ id, label, hint, error }}>
      <textarea {...input} {...control} className="field" />
    </Frame>
  );
}

export function SelectField({
  label,
  hint,
  error,
  ...input
}: FieldProps & ComponentProps<"select">) {
  const { id, control } = useField({ hint, error });
  return (
    <Frame {...{ id, label, hint, error }}>
      <select {...input} {...control} className="field" />
    </Frame>
  );
}

export function FormError({ message }: { message?: string }) {
  return (
    <div role="alert">
      {message ? (
        <p className="flex gap-2.5 rounded-lg bg-lost/15 px-4 py-3 font-medium text-lost-deep">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" /> {message}
        </p>
      ) : null}
    </div>
  );
}
