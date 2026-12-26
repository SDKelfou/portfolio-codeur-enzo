import { getLegal as published } from "./content";
import type { LegalPageKey } from "./content";
import { getDraft } from "./brouillon";

declare const __LEGAL_NEW__: boolean;
declare const __LEGAL_DRAFT__: boolean;

/* Vrai sur les aperçus tant que les textes ne sont pas validés. */
export const isDraft = __LEGAL_DRAFT__;
export const getLegal = (lang: string, page: LegalPageKey) => (__LEGAL_NEW__ ? getDraft(lang, page) : published(lang, page));
