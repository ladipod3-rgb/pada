import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { safePath } from "@/lib/safe-path";
import { getUser } from "@/server/session";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const next = safePath((await searchParams).next);
  if (await getUser()) redirect(next);
  return (
    <>
      <h1 className="display mb-6 text-3xl">Create your account</h1>
      <AuthForm mode="signup" next={next} />
    </>
  );
}
