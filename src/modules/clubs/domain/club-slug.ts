import { InvalidClubSlugError, ReservedClubSlugError } from "./errors";

const MIN_LENGTH = 3;
const MAX_LENGTH = 40;
const SLUG_FORMAT = /^[a-z0-9]+$/;

/**
 * Clubs live at the root (convoley.pe/<slug>), so a slug can't take the name of one of our own
 * routes, current or planned.
 */
const RESERVED_ROUTES = [
  "admin",
  "api",
  "app",
  "ayuda",
  "c",
  "club",
  "clubes",
  "convocatorias",
  "convoley",
  "crear-club",
  "club-suspendido",
  "ingresar",
  "inscripcion",
  "invitacion",
  "logos",
  "mis-inscripciones",
  "mis-pedidos",
  "pedido",
  "perfil",
  "plan",
  "planes",
  "plataforma",
  "privacidad",
  "recuperar",
  "registro",
  "salir",
  "terminos",
  "tienda",
  "vouchers",
  "www",
];
// Compared without hyphens, as slugs are: "mis-inscripciones" also blocks "misinscripciones",
// and a request to /mis-inscripciones is recognized as our route.
const RESERVED_SLUGS = new Set(RESERVED_ROUTES.map((route) => route.replaceAll("-", "")));

/**
 * URL identifier of a club, made from its name: "Vóley Miraflores" lives at
 * convoley.pe/voleymiraflores. Spaces, hyphens and symbols are dropped, so two names that only
 * differ in them are the same club name.
 */
export class ClubSlug {
  private constructor(readonly value: string) {}

  static create(raw: string): ClubSlug {
    const slug = raw
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    if (slug.length < MIN_LENGTH || slug.length > MAX_LENGTH || !SLUG_FORMAT.test(slug)) {
      throw new InvalidClubSlugError(raw);
    }
    if (RESERVED_SLUGS.has(slug)) throw new ReservedClubSlugError(slug);
    return new ClubSlug(slug);
  }
}
