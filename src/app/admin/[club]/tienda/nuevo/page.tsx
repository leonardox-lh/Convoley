import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { PanelIntro } from "../../panel-hero";
import { MAX_PRODUCT_PHOTOS } from "@/modules/store";
import { isClubPro } from "@/modules/billing";
import { ProUpsell } from "../../pro-upsell";
import { requireOrganizer } from "../../require-organizer";
import { ProductForm } from "../product-forms";

type Props = PageProps<"/admin/[club]/tienda/nuevo">;

/** HU-23: add a product on its own page, laid out like the edit page. */
export default function NewProductPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <NewProductContent params={params} />
      </Suspense>
    </main>
  );
}

async function NewProductContent({ params }: Pick<Props, "params">) {
  const clubSlug = (await params).club;
  const organizer = await requireOrganizer(clubSlug, "manage_club");
  if (!organizer) notFound();
  if (!(await isClubPro(organizer.clubId))) {
    return <ProUpsell clubSlug={clubSlug} feature="Tienda" />;
  }

  return (
    <div className="flex flex-col gap-6">
      <PanelIntro eyebrow="Volver a la tienda" eyebrowHref={`/admin/${clubSlug}/tienda`} />
      <ProductForm clubSlug={clubSlug} maxPhotos={MAX_PRODUCT_PHOTOS} />
    </div>
  );
}
