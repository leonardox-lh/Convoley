import { EyeOff, Images, Package, Pencil, Plus, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatSoles } from "@/lib/money";
import { cn } from "@/lib/utils";
import { clubLogoPath, findClubBySlug } from "@/modules/clubs";
import { listProducts } from "@/modules/store";
import { VolleyballLoader } from "@/components/volleyball";
import { isClubPro } from "@/modules/billing";
import { ProUpsell } from "../../pro-upsell";
import { requireOrganizer } from "../../require-organizer";
import { BLUE_BUTTON, BLUE_OUTLINE_BUTTON } from "../panel-buttons";
import { stockInputText } from "../../tienda/stock-input";

type Props = PageProps<"/admin/[club]/tienda">;

/** HU-23: the club's products and the button to add a new one. */
export default function StorePage({ params }: Props) {
  return (
    <Suspense fallback={<VolleyballLoader />}>
      <StoreContent params={params} />
    </Suspense>
  );
}

async function StoreContent({ params }: Pick<Props, "params">) {
  const clubSlug = (await params).club;
  const organizer = await requireOrganizer(clubSlug, "manage_club");
  if (!organizer) notFound();
  if (!(await isClubPro(organizer.clubId))) {
    return <ProUpsell clubSlug={clubSlug} feature="Tienda" />;
  }
  const club = await findClubBySlug(clubSlug);
  if (!club) notFound();
  const products = await listProducts(club.id, { onlyActive: false });

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-2">
        <Link href={`/admin/${clubSlug}/pedidos`} className={BLUE_OUTLINE_BUTTON}>
          <Package aria-hidden />
          Ver pedidos
        </Link>
        <Link href={`/admin/${clubSlug}/tienda/nuevo`} className={BLUE_BUTTON}>
          <Plus aria-hidden />
          Agregar producto
        </Link>
      </div>
      {products.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          Aún no tienes productos.
        </p>
      ) : (
        // The players' store grid, so the organizer sees what they see; each card opens the editor.
        <ul aria-label="Productos" className="grid grid-cols-2 gap-3">
          {products.map((product) => (
            <li key={product.id}>
              <Link
                href={`/admin/${clubSlug}/tienda/${product.id}`}
                className={cn(
                  "card-interactive flex h-full flex-col overflow-hidden p-0",
                  !product.isActive && "opacity-70",
                )}
              >
                <span className="relative flex aspect-square items-center justify-center bg-primary/10 text-primary">
                  {product.imageKeys[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element -- served by our own route
                    <img
                      src={clubLogoPath(product.imageKeys[0])}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : (
                    <ShoppingBag className="size-10" aria-hidden />
                  )}
                  {product.imageKeys.length > 1 && (
                    <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-xs font-semibold text-white">
                      <Images className="size-3.5" aria-hidden />
                      {product.imageKeys.length}
                    </span>
                  )}
                  {!product.isActive && (
                    <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-xs font-semibold text-white">
                      <EyeOff className="size-3.5" aria-hidden />
                      Oculto
                    </span>
                  )}
                </span>
                <span className="flex flex-1 flex-col gap-0.5 p-3">
                  <span className="leading-tight font-semibold first-letter:uppercase">
                    {product.name}
                  </span>
                  <span className="text-lg font-extrabold tracking-tight text-primary">
                    {formatSoles(product.priceCents)}
                  </span>
                  <span className="mt-auto flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    Stock: {stockInputText(product) || "sin límite"}
                    <Pencil className="size-3.5 shrink-0" aria-label="Editar" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
