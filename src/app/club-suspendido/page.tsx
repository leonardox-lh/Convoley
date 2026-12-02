import type { Metadata } from "next";
import { ShieldOff } from "lucide-react";
import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ConvoleyWhatsAppButton } from "../whatsapp-button";

export const metadata: Metadata = { title: "Club suspendido · Convoley", robots: { index: false } };

export default function SuspendedClubPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 pt-4 pb-8">
      <PageHeading icon={ShieldOff} eyebrow="Convoley" title="Tu club está suspendido">
        Tu club no se ve en Convoley y no puedes editarlo ni crear convocatorias. Escríbenos para
        reactivarlo.
      </PageHeading>
      <ConvoleyWhatsAppButton message="Hola, quiero reactivar mi club en Convoley." />
      <Link href="/" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11")}>
        Ir al inicio
      </Link>
    </main>
  );
}
