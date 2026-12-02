import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/app-url";

// Private pages: panels, accounts and personal receipts. Clubs and events stay crawlable.
const PRIVATE_PATHS = [
  "/admin/",
  "/api/",
  "/perfil",
  "/ingresar",
  "/recuperar",
  "/crear-club",
  "/plataforma",
  "/invitacion/",
  "/inscripcion/",
  "/pedido/",
  "/plan/",
  "/mis-inscripciones",
  "/mis-pedidos",
];

export default async function robots(): Promise<MetadataRoute.Robots> {
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    sitemap: `${await appUrl()}/sitemap.xml`,
  };
}
