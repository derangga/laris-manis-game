// Who each customer is: on the name sign of a new one, and said of a queue's front.
import type { Look } from "@laris/game/customer";
import { m } from "../../paraglide/messages.js";

export const NAMES: Readonly<Record<Look, () => string>> = {
  ibu: m.name_ibu,
  kid: m.name_kid,
  bapak: m.name_bapak,
  ojek: m.name_ojek,
  koki: m.name_koki,
  tante: m.name_tante,
  kakek: m.name_kakek,
  adik: m.name_adik,
  pos: m.name_pos,
  guru: m.name_guru,
  kribo: m.name_kribo,
  mempelai: m.name_mempelai,
  pengantin: m.name_pengantin,
  satpam: m.name_satpam,
  dino: m.name_dino,
  lari: m.name_lari,
  koper: m.name_koper,
  pantai: m.name_pantai,
  kupon: m.name_kupon,
  kembar: m.name_kembar,
  gamer: m.name_gamer,
  kuat: m.name_kuat,
  piyama: m.name_piyama,
  syal: m.name_syal,
  dalang: m.name_dalang,
  selancar: m.name_selancar,
  konten: m.name_konten,
  cilik: m.name_cilik,
};
