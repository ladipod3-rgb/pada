"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { safePath } from "@/lib/safe-path";
import { fieldErrors, loginSchema, signupSchema, type FieldErrors } from "@/lib/validation";
import { hashPassword, verifyPassword } from "../password";
import { allow, clientIp } from "../rate-limit";
import { endSession, startSession } from "../session";

export type AuthState = { errors?: FieldErrors; values?: Record<string, string> };

const TOO_MANY = "Too many attempts. Wait a few minutes and try again.";

/** Echoed back so React's post-action form reset does not wipe what was typed. */
function typed(form: FormData) {
  const values: Record<string, string> = {};
  for (const name of ["name", "email", "phone"]) values[name] = String(form.get(name) ?? "");
  return values;
}

export async function signup(_: AuthState, form: FormData): Promise<AuthState> {
  const values = typed(form);
  const parsed = signupSchema.safeParse({
    ...values,
    password: String(form.get("password") ?? ""),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  // Generous, because a whole hall can share one campus IP address.
  if (!(await allow(`signup:${await clientIp()}`, 30, 60))) {
    return { errors: { form: TOO_MANY }, values };
  }

  const { password, ...profile } = parsed.data;
  const db = await getDb();
  const [user] = await db
    .insert(users)
    .values({ ...profile, passwordHash: await hashPassword(password) })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id });
  if (!user) {
    return {
      errors: { email: "There is already an account with this email. Log in instead." },
      values,
    };
  }

  await startSession(user.id);
  redirect(safePath(form.get("next")));
}

export async function login(_: AuthState, form: FormData): Promise<AuthState> {
  const values = typed(form);
  const parsed = loginSchema.safeParse({
    email: values.email,
    password: String(form.get("password") ?? ""),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const { email, password } = parsed.data;
  const ip = await clientIp();
  // Keyed on IP + email, so nobody can lock a classmate out of their own account.
  const [perAccount, perIp] = await Promise.all([
    allow(`login:${ip}:${email}`, 8, 15),
    allow(`login:${ip}`, 100, 15),
  ]);
  if (!perAccount || !perIp) return { errors: { form: TOO_MANY }, values };

  const db = await getDb();
  const [user] = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, email));
  if (!(await verifyPassword(password, user?.passwordHash)) || !user) {
    return { errors: { form: "That email and password do not match." }, values };
  }

  await startSession(user.id);
  redirect(safePath(form.get("next")));
}

export async function logout() {
  await endSession();
  redirect("/");
}
