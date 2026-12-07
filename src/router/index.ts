import type { RouterOptions } from "vue-router";

import AdvancementView from "../views/AdvancementView.vue";
import CharacterTunnelView from "../views/CharacterTunnelView.vue";
import DiceView from "../views/DiceView.vue";
import GrimoireView from "../views/GrimoireView.vue";
import InventoryView from "../views/InventoryView.vue";
import NotesView from "../views/NotesView.vue";
import PersosView from "../views/PersosView.vue";
import ProfileView from "../views/ProfileView.vue";
import SettingsView from "../views/SettingsView.vue";
import SkillsView from "../views/SkillsView.vue";

export const routes: RouterOptions["routes"] = [
  {
    path: "/",
    redirect: "/characters",
  },
  {
    path: "/characters",
    name: "characters",
    component: PersosView,
    meta: { label: "Personnages" },
  },
  {
    path: "/characters/create",
    name: "character-create",
    component: CharacterTunnelView,
    meta: { label: "Créer" },
  },
  {
    path: "/characters/:id/profile",
    name: "character-profile",
    component: ProfileView,
    meta: { label: "Profil" },
  },
  {
    path: "/characters/:id/inventory",
    name: "character-inventory",
    component: InventoryView,
    meta: { label: "Inventaire" },
  },
  {
    path: "/characters/:id/notes",
    name: "character-notes",
    component: NotesView,
    meta: { label: "Notes" },
  },
  {
    path: "/characters/:id/spells",
    name: "character-spells",
    component: GrimoireView,
    meta: { label: "Grimoire" },
  },
  {
    path: "/characters/:id/skills",
    name: "character-skills",
    component: SkillsView,
    meta: { label: "Compétences" },
  },
  {
    path: "/characters/:id/advancement",
    name: "character-advancement",
    component: AdvancementView,
    meta: { label: "Avancement" },
  },
  {
    path: "/characters/:id/edit",
    name: "character-edit",
    component: CharacterTunnelView,
    meta: { label: "Édition" },
  },
  {
    path: "/settings",
    name: "settings",
    component: SettingsView,
    meta: { label: "Paramètres" },
  },
  {
    path: "/dice",
    name: "dice",
    component: DiceView,
    meta: { label: "Dés" },
  },
];

export const routerOptions: Pick<RouterOptions, "routes"> = {
  routes,
};
