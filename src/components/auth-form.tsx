"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup } from "@/server/actions/auth";
import { FormError, TextField } from "./form";
import { button } from "./ui";

type Props = {
  mode: "login" | "signup";
  next: string;
  demo?: { email: string; password: string } | null;
};

export function AuthForm({ mode, next, demo }: Props) {
  const isSignup = mode === "signup";
  const [state, action, pending] = useActionState(isSignup ? signup : login, {});
  const { errors, values } = state;

  return (
    <>
      <form action={action} noValidate className="space-y-5">
        <input type="hidden" name="next" value={next} />
        {isSignup ? (
          <TextField
            label="Name"
            name="name"
            autoComplete="name"
            defaultValue={values?.name}
            error={errors?.name}
            hint="Others only see your first name until you accept each other."
          />
        ) : null}
        <TextField
          label="Email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          defaultValue={values?.email}
          error={errors?.email}
        />
        {isSignup ? (
          <TextField
            label="WhatsApp number"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="0803 123 4567"
            hint="Hidden. Shared only with someone when a handover is agreed."
            defaultValue={values?.phone}
            error={errors?.phone}
          />
        ) : null}
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          hint={isSignup ? "At least 8 characters." : undefined}
          error={errors?.password}
        />
        <FormError message={errors?.form} />
        <button className={button("primary", "w-full")} disabled={pending}>
          {pending ? "One moment…" : isSignup ? "Create account" : "Log in"}
        </button>
      </form>

      {demo ? (
        <form action={action} className="mt-3">
          <input type="hidden" name="next" value={next} />
          <input type="hidden" name="email" value={demo.email} />
          <input type="hidden" name="password" value={demo.password} />
          <button className={button("found", "w-full")} disabled={pending}>
            Use the demo account
          </button>
        </form>
      ) : null}

      <p className="mt-6 text-center text-muted">
        {isSignup ? "Already have an account? " : "New here? "}
        <Link
          href={`${isSignup ? "/login" : "/signup"}?next=${encodeURIComponent(next)}`}
          className="font-semibold text-adire-700 underline underline-offset-4"
        >
          {isSignup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </>
  );
}
