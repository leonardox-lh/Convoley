import { redirect } from "next/navigation";

// Sign-up is Google-only now, and Google sign-in creates the account on first use.
export default async function SignUpPage({ searchParams }: PageProps<"/registro">) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") params.set(key, value);
  }
  const query = params.toString();
  redirect(query ? `/ingresar?${query}` : "/ingresar");
}
