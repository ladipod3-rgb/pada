import { z } from "zod";
import { CATEGORY_KEYS } from "@/data/categories";
import { getPlace } from "@/data/places";
import { addDays, campusDate } from "./dates";
import { normalisePhone } from "./phone";

const text = (min: number, max: number, message: string) =>
  z.string().trim().min(min, message).max(max, `Keep this under ${max} characters`);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .optional()
    .transform((value) => value || null);

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(200, "That email is too long")
  .pipe(z.email("Enter a valid email address"));

export const signupSchema = z.object({
  name: text(2, 60, "Enter your name"),
  email,
  phone: z.string().transform((value, ctx) => {
    const phone = normalisePhone(value);
    if (phone) return phone;
    ctx.addIssue({
      code: "custom",
      message: "Enter a Nigerian mobile number, e.g. 0803 123 4567",
    });
    return z.NEVER;
  }),
  password: z.string().min(8, "Use at least 8 characters").max(128, "That password is too long"),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(128, "That password is too long"),
});

export const itemSchema = z
  .object({
    type: z.enum(["lost", "found"], "Choose lost or found"),
    category: z.enum(CATEGORY_KEYS, "Choose a category"),
    title: text(3, 80, "Give the item a short name"),
    description: text(10, 800, "Add a little more detail, at least 10 characters"),
    place: z.string().refine((slug) => Boolean(getPlace(slug)), "Choose a place"),
    placeDetail: optionalText(120),
    occurredOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date")
      .refine((day) => !Number.isNaN(Date.parse(day)), "Choose a date")
      .refine((day) => day <= campusDate(), "That date is in the future")
      .refine((day) => day >= addDays(campusDate(), -365), "Choose a date within the last year"),
    heldAt: optionalText(120),
    question: optionalText(160),
  })
  .refine((item) => item.type !== "found" || (item.question?.length ?? 0) >= 8, {
    path: ["question"],
    error: "Ask something only the real owner could answer",
    // Run even when other fields failed, so every problem shows up in one go.
    when: ({ value }) => typeof value === "object" && value !== null,
  })
  .transform((item) => (item.type === "lost" ? { ...item, question: null, heldAt: null } : item));

export const claimSchema = z.object({
  message: text(5, 500, "Add a bit more detail so they can be sure"),
});

export type FieldErrors = Record<string, string | undefined>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return errors;
}
