import { House } from "lucide-react";
import Link from "next/link";
import { BouncingBall } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      {/* A big gray 404 whose 0 is the logo ball, hopping like on the sign-in page. */}
      <p
        aria-hidden
        className="flex items-baseline pt-16 text-8xl leading-none font-extrabold text-muted-foreground/40"
      >
        4
        <BouncingBall ballClassName="mx-[0.04em] size-[0.72em] shrink-0" />4
      </p>
      <h1 className="text-2xl font-semibold tracking-tight">No encontramos esta página</h1>
      <p className="text-sm text-muted-foreground">
        Esta pelota salió de la cancha. Revisa el link o pídele uno nuevo al organizador.
      </p>
      <Link
        href="/"
        className={buttonVariants({ size: "lg", className: "mt-2 h-11 w-full max-w-64 gap-2" })}
      >
        <House aria-hidden />
        Ir al inicio
      </Link>
    </main>
  );
}
