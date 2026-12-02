import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { isDemo } from "@/db";
import { DEMO_LOGIN } from "@/db/seed";
import { safePath } from "@/lib/safe-path";
import { getUser } from "@/server/session";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const next = safePath((await searchParams).next);
  if (await getUser()) redirect(next);
  return (
    <>
      <h1 className="display mb-6 text-3xl">Welcome back</h1>
      <AuthForm mode="login" next={next} demo={isDemo ? DEMO_LOGIN : null} />
    </>
  );
}
