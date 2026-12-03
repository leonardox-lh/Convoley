import Image from "next/image";
import { cn } from "@/lib/utils";

/** Christmas touch: a Santa hat perched on a round icon. Art: freepik.com. */
export function SantaHat({ className }: { className?: string }) {
  return (
    <Image
      src="/christmas/santa-hat.png"
      alt=""
      width={160}
      height={103}
      className={cn("pointer-events-none h-auto drop-shadow-sm", className)}
    />
  );
}
