import { Package, Plus, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatSoles } from "@/lib/money";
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
      <ul aria-label="Productos" className="flex flex-col gap-2">
        {products.map((product) => (
          <li key={product.id}>
            <Link
              href={`/admin/${clubSlug}/tienda/${product.id}`}
              className="card-interactive flex items-center gap-3 p-3"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate font-medium">
                  {product.name}
                  {!product.isActive && (
                    <span className="text-sm text-muted-foreground"> · oculto</span>
                  )}
                </span>
                <span className="text-sm text-muted-foreground">
                  {formatSoles(product.priceCents)} · Stock{" "}
                  {stockInputText(product) || "sin límite"}
                </span>
                <span className="text-sm text-muted-foreground">
                  {product.imageKeys.length} {product.imageKeys.length === 1 ? "foto" : "fotos"}
                </span>
              </span>
              {product.imageKeys[0] ? (
                // eslint-disable-next-line @next/next/no-img-element -- served by our own route
                <img
                  src={clubLogoPath(product.imageKeys[0])}
                  alt=""
                  className="size-20 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <span className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ShoppingBag className="size-8" aria-hidden />
                </span>
              )}
            </Link>
          </li>
        ))}
        {products.length === 0 && (
          <li className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            Aún no tienes productos.
          </li>
        )}
      </ul>
    </div>
  );
}
