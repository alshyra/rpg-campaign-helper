<template>
  <div class="grid gap-6">
    <section class="grid gap-5 rounded-3xl border border-white/5 bg-stone-900/40 p-6">
      <div class="flex items-center justify-between gap-3">
        <div>
          <p class="m-0 text-[10px] font-black uppercase tracking-[0.3em] text-amber-600">Jet de dés</p>
          <h2 class="m-0 mt-1 font-(family-name:--serif) text-2xl italic text-amber-100">1d6 − 1d6</h2>
        </div>
        <span class="rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-400">
          Moyenne 0
        </span>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="grid gap-1.5">
          <span class="text-xs text-(--text-soft)">Compétence</span>
          <Select
            v-model="skillId"
            :options="skillOptions"
            placeholder="— Aucune —"
          />
        </div>
        <div class="grid gap-1.5">
          <span class="text-xs text-(--text-soft)">Caractéristique</span>
          <Select
            v-model="statKey"
            :options="statOptions"
            placeholder="— Aucune —"
          />
        </div>
      </div>

      <p
        v-if="!hasCharacter"
        class="m-0 text-xs italic text-stone-600"
      >
        Aucun personnage actif : le jet se fait sans bonus. Sélectionne un personnage pour retrouver ses compétences et
        caractéristiques.
      </p>

      <div class="flex items-center justify-center gap-4 py-2">
        <DiceFace
          :value="displayA"
          :rolling="rolling"
        />
        <span class="font-(family-name:--serif) text-3xl text-stone-500">−</span>
        <DiceFace
          :value="displayB"
          :rolling="rolling"
        />
      </div>

      <Button
        variant="primary"
        class="w-full gap-2 py-4 text-base font-black uppercase tracking-widest text-black transition-all hover:bg-amber-500 active:scale-[0.99]"
        :disabled="rolling"
        @click="roll"
      >
        <Dices
          class="h-5 w-5"
          :stroke-width="2"
        />
        Lancer
      </Button>

      <div
        v-if="lastRoll"
        class="grid gap-1 rounded-2xl border border-white/5 bg-black/30 p-4 font-mono text-sm"
      >
        <div class="flex items-center justify-between text-stone-400">
          <span>Dés</span>
          <span class="text-stone-200">{{ lastRoll.dieA }} − {{ lastRoll.dieB }} = {{ signed(lastRoll.difference) }}</span>
        </div>
        <div
          v-if="lastRoll.skillLabel"
          class="flex items-center justify-between text-stone-400"
        >
          <span>{{ lastRoll.skillLabel }}</span>
          <span class="text-stone-200">{{ signed(lastRoll.skillValue) }}</span>
        </div>
        <div
          v-if="lastRoll.statLabel"
          class="flex items-center justify-between text-stone-400"
        >
          <span>{{ lastRoll.statLabel }}</span>
          <span class="text-stone-200">{{ signed(lastRoll.statValue) }}</span>
        </div>
        <div class="mt-1 flex items-center justify-between border-t border-white/10 pt-2">
          <span class="text-[10px] font-black uppercase tracking-widest text-amber-600">Total</span>
          <span
            class="font-(family-name:--serif) text-3xl"
            :class="lastRoll.total >= 0 ? 'text-amber-200' : 'text-red-300/80'"
          >
            {{ signed(lastRoll.total) }}
          </span>
        </div>
      </div>
    </section>

    <section
      v-if="history.length > 0"
      class="grid gap-3 rounded-3xl border border-white/5 bg-stone-900/30 p-5"
    >
      <div class="flex items-center justify-between">
        <h3 class="m-0 text-[10px] font-black uppercase tracking-[0.25em] text-amber-600">Derniers jets</h3>
        <button
          type="button"
          class="text-[10px] uppercase tracking-widest text-stone-600 transition-colors hover:text-red-400"
          @click="clearHistory"
        >
          Effacer
        </button>
      </div>

      <ul class="m-0 grid list-none gap-2 p-0">
        <li
          v-for="entry in history"
          :key="entry.id"
          class="flex items-center gap-3 rounded-xl border border-white/5 bg-black/25 px-3 py-2"
        >
          <DiceFace
            :value="entry.dieA"
            size="sm"
          />
          <DiceFace
            :value="entry.dieB"
            size="sm"
          />
          <span class="flex-1 truncate text-xs text-stone-500">
            {{ entry.skillLabel || "—" }} · {{ entry.statLabel || "—" }}
          </span>
          <span
            class="font-mono text-sm font-bold"
            :class="entry.total >= 0 ? 'text-amber-200' : 'text-red-300/80'"
          >
            {{ signed(entry.total) }}
          </span>
          <span class="hidden text-[10px] uppercase tracking-widest text-stone-700 sm:block">{{
            timeLabel(entry.at)
          }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { Dices } from "@lucide/vue";
import { storeToRefs } from "pinia";
import { computed, ref } from "vue";

import DiceFace from "../components/dice/DiceFace.vue";
import Button from "../components/ui/Button.vue";
import Select from "../components/ui/Select.vue";
import { useCharacterStore } from "../stores/character";

const HISTORY_KEY = "rpg-player-helper::dice-history";
const MAX_HISTORY = 10;
const ROLL_ANIMATION_MS = 550;

type RollEntry = {
  id: string;
  at: string;
  dieA: number;
  dieB: number;
  difference: number;
  skillLabel: string;
  skillValue: number;
  statLabel: string;
  statValue: number;
  total: number;
};

const { state } = storeToRefs(useCharacterStore());

const hasCharacter = computed(() => state.value !== null);
const skills = computed(() => state.value?.skills ?? []);
const stats = computed(() => state.value?.stats ?? []);

const skillId = ref("");
const statKey = ref("");

const NONE_OPTION = { value: "", label: "— Aucune —" };

const skillOptions = computed(() => [
  NONE_OPTION,
  ...skills.value.map((skill) => ({ value: skill.id, label: `${skill.name} (${skill.value})` })),
]);
const statOptions = computed(() => [
  NONE_OPTION,
  ...stats.value.map((stat) => ({ value: stat.key, label: `${stat.label} (${stat.value})` })),
]);

const rolling = ref(false);
const displayA = ref<number | null>(null);
const displayB = ref<number | null>(null);
const lastRoll = ref<RollEntry | null>(null);

function loadHistory(): RollEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as RollEntry[]).slice(0, MAX_HISTORY) : [];
  } catch {
    return [];
  }
}

const history = ref<RollEntry[]>(loadHistory());

const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);

const timeLabel = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

const rollDie = () => Math.floor(Math.random() * 6) + 1;

const roll = () => {
  if (rolling.value) return;
  rolling.value = true;

  const startedAt = Date.now();
  const shuffler = window.setInterval(() => {
    displayA.value = rollDie();
    displayB.value = rollDie();
  }, 70);

  window.setTimeout(() => {
    window.clearInterval(shuffler);

    const dieA = rollDie();
    const dieB = rollDie();
    const skill = skills.value.find((item) => item.id === skillId.value);
    const stat = stats.value.find((item) => item.key === statKey.value);
    const difference = dieA - dieB;
    const skillValue = skill?.value ?? 0;
    const statValue = stat?.value ?? 0;

    displayA.value = dieA;
    displayB.value = dieB;
    rolling.value = false;

    const entry: RollEntry = {
      id: `roll-${startedAt}`,
      at: new Date().toISOString(),
      dieA,
      dieB,
      difference,
      skillLabel: skill?.name ?? "",
      skillValue,
      statLabel: stat?.label ?? "",
      statValue,
      total: difference + skillValue + statValue,
    };

    lastRoll.value = entry;
    history.value = [entry, ...history.value].slice(0, MAX_HISTORY);
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history.value));
    } catch {
      // quota / mode privé : l'historique reste en mémoire
    }
  }, ROLL_ANIMATION_MS);
};

const clearHistory = () => {
  history.value = [];
  lastRoll.value = null;
  try {
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    // rien à faire
  }
};
</script>
