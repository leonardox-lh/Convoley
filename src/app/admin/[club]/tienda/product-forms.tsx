"use client";

import { useActionState } from "react";
import {
  Field,
  fieldClass,
  floatingFieldClass,
  FormMessage,
  submitKeepingValues,
  TextField,
} from "@/components/form";
import { PhotoPicker } from "@/components/photo-picker";
import { Button } from "@/components/ui/button";
import { saveProductAction, toggleProductAction, type ProductActionState } from "./actions";

const IDLE: ProductActionState = { status: "idle" };
const PHOTO_HINT = "Hasta 2 MB cada una, en JPG, PNG o WebP. La primera es la portada.";

export interface ProductFormValues {
  productId?: string;
  name: string;
  description: string;
  price: string;
  stock: string;
}

/** Without `values` it creates a product, with up to `maxPhotos` photos picked up front. */
export function ProductForm(props: {
  clubSlug: string;
  values?: ProductFormValues;
  maxPhotos?: number;
}) {
  const [state, action, pending] = useActionState(saveProductAction, IDLE);
  const values = props.values;
  return (
    <form onSubmit={submitKeepingValues(action)} className="flex flex-col gap-4">
      <input type="hidden" name="clubSlug" value={props.clubSlug} />
      {values?.productId && <input type="hidden" name="productId" value={values.productId} />}
      {props.maxPhotos && (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Fotos</h2>
            <PhotoPicker name="photos" max={props.maxPhotos} />
            <p className="px-1 text-xs text-muted-foreground">
              Hasta {props.maxPhotos} fotos. {PHOTO_HINT}
            </p>
          </section>
          <h2 className="text-lg font-semibold">Datos</h2>
        </>
      )}
      <TextField
        label="Nombre"
        name="name"
        defaultValue={values?.name}
        placeholder="Polo del club"
      />
      <Field label="Descripción (opcional)" float="always">
        <textarea
          name="description"
          rows={2}
          defaultValue={values?.description}
          className={fieldClass}
        />
      </Field>
      <TextField
        label="Precio (S/)"
        name="price"
        inputMode="decimal"
        defaultValue={values?.price}
        placeholder="45.00"
      />
      {values?.stock !== undefined && (
        <input type="hidden" name="loadedStock" value={values.stock} />
      )}
      <Field
        label="Stock"
        hint={
          <>
            Por talla: &quot;S:3, M:5&quot;. Sin tallas, solo el número. Si no quieres controlarlo,
            déjalo vacío o escribe un texto como &quot;A pedido&quot;.
          </>
        }
      >
        <input
          name="stock"
          defaultValue={values?.stock}
          placeholder="S:3, M:5, L:0  o  10 si es talla única"
          className={floatingFieldClass}
        />
      </Field>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
      <Button type="submit" size="lg" className="h-11" disabled={pending}>
        {values?.productId ? "Guardar cambios" : "Crear producto"}
      </Button>
    </form>
  );
}

export function ToggleProductForm(props: {
  clubSlug: string;
  productId: string;
  isActive: boolean;
}) {
  const [state, action, pending] = useActionState(toggleProductAction, IDLE);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="clubSlug" value={props.clubSlug} />
      <input type="hidden" name="productId" value={props.productId} />
      <input type="hidden" name="isActive" value={String(!props.isActive)} />
      <Button type="submit" variant="outline" className="h-11" disabled={pending}>
        {props.isActive ? "Ocultar de la tienda" : "Publicar en la tienda"}
      </Button>
      {state.status === "error" && <FormMessage tone="error">{state.message}</FormMessage>}
    </form>
  );
}
