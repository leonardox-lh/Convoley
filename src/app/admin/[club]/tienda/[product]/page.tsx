import { VolleyballLoader } from "@/components/volleyball";
import { PanelIntro } from "../../panel-hero";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { centsToSolesText } from "@/lib/money";
import { clubLogoPath, findClubBySlug } from "@/modules/clubs";
import { findProduct, MAX_PRODUCT_PHOTOS } from "@/modules/store";
import { isClubPro } from "@/modules/billing";
import { ProUpsell } from "../../pro-upsell";
import { requireOrganizer } from "../../require-organizer";
import { SavedPhotos } from "@/components/saved-photos";
import { addPhotoAction, removePhotoAction } from "../actions";
import { ProductForm, ToggleProductForm } from "../product-forms";
import { stockInputText } from "../stock-input";

type Props = PageProps<"/admin/[club]/tienda/[product]">;

/** HU-23: edit a product, its stock per size and up to 5 photos. */
export default function ProductPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <ProductContent params={params} />
      </Suspense>
    </main>
  );
}

async function ProductContent({ params }: Pick<Props, "params">) {
  const { club: clubSlug, product: productId } = await params;
  const organizer = await requireOrganizer(clubSlug, "manage_club");
  if (!organizer) notFound();
  if (!(await isClubPro(organizer.clubId))) {
    return <ProUpsell clubSlug={clubSlug} feature="Tienda" />;
  }
  const club = await findClubBySlug(clubSlug);
  const product = club && (await findProduct(club.id, productId));
  if (!product) notFound();

  return (
    <div className="flex flex-col gap-6">
      <PanelIntro eyebrow="Volver a la tienda" eyebrowHref={`/admin/${clubSlug}/tienda`} />
      <SavedPhotos
        fields={{ clubSlug, productId: product.id }}
        photos={product.imageKeys.map((key) => ({ key, url: clubLogoPath(key) }))}
        max={MAX_PRODUCT_PHOTOS}
        add={addPhotoAction}
        remove={removePhotoAction}
        hint="Hasta 2 MB cada una, en JPG, PNG o WebP. La primera es la portada."
      />
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Datos</h2>
        <ProductForm
          clubSlug={clubSlug}
          values={{
            productId: product.id,
            name: product.name,
            description: product.description ?? "",
            price: centsToSolesText(product.priceCents),
            stock: stockInputText(product),
          }}
        />
      </section>
      <ToggleProductForm clubSlug={clubSlug} productId={product.id} isActive={product.isActive} />
    </div>
  );
}
