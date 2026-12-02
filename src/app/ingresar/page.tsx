import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { currentUserId } from "@/modules/identity";
import { GoogleSignInButton } from "./google-sign-in-button";
import { RETURN_PATH_PARAM, safeReturnPath } from "./sign-in-with-password";

// Errors Auth.js puts in ?error= when it redirects back here (Google sign-in).
const REDIRECT_ERRORS: Record<string, string> = {
  OAuthAccountNotLinked:
    "Ese correo ya tiene una cuenta con contraseña y no se puede vincular con Google.",
};
const GENERIC_REDIRECT_ERROR = "No pudimos iniciar tu sesión. Vuelve a intentarlo.";

type SearchParams = PageProps<"/ingresar">["searchParams"];

export default function SignInPage({ searchParams }: PageProps<"/ingresar">) {
  return (
    <AuthShell title="Ingresa a Convoley" description="Usa tu cuenta de Google para continuar.">
      <Suspense>
        <SignInOptions searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function SignInOptions({ searchParams }: { searchParams: SearchParams }) {
  const { error, [RETURN_PATH_PARAM]: returnParam } = await searchParams;
  const code = typeof error === "string" ? error : undefined;
  const returnPath = safeReturnPath(returnParam);
  // Already signed in: no point signing in twice, go straight to where they were headed.
  if (await currentUserId()) redirect(returnPath);
  return (
    <>
      {code && (
        <p role="alert" className="text-sm text-destructive">
          {REDIRECT_ERRORS[code] ?? GENERIC_REDIRECT_ERROR}
        </p>
      )}
      <GoogleSignInButton returnPath={returnPath} />
      <p className="text-center text-sm">
        <Link href="/" className="font-medium text-primary underline underline-offset-4">
          Continuar como invitado
        </Link>
      </p>
    </>
  );
}
