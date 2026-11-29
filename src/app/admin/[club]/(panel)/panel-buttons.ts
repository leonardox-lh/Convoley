import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// cn, not buttonVariants' className: only a merge lets the blue border beat the variant's.
export const BLUE_OUTLINE_BUTTON = cn(
  buttonVariants({ variant: "outline", size: "lg" }),
  "h-11 gap-1.5 border-primary bg-transparent text-primary hover:bg-primary/10 hover:text-primary",
);
export const BLUE_BUTTON = cn(buttonVariants({ size: "lg" }), "h-11 gap-1.5");
