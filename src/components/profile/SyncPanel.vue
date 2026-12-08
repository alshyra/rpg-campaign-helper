<template>
  <section class="grid gap-6 rounded-3xl border border-white/5 bg-stone-900/40 p-6">
    <h3 class="m-0 font-(family-name:--serif) text-lg text-amber-100">Synchronisation serveur</h3>

    <div class="flex items-center gap-3 rounded-xl bg-stone-800/50 p-4">
      <CloudUpload
        v-if="status !== 'offline'"
        class="h-5 w-5 text-green-400"
        :stroke-width="1.8"
      />
      <CloudOff
        v-else
        class="h-5 w-5 text-red-400"
        :stroke-width="1.8"
      />
      <div class="flex-1">
        <p
          class="m-0 font-bold"
          :class="status === 'offline' ? 'text-red-400' : 'text-green-400'"
        >
          {{ statusLabel }}
        </p>
        <p
          v-if="lastSyncedAt && status !== 'offline'"
          class="m-0 text-xs text-stone-500"
        >
          Dernière sauvegarde : {{ syncLabel }}
        </p>
        <p
          v-else-if="status === 'offline'"
          class="m-0 text-xs text-stone-500"
        >
          {{
            sessionExpired
              ? "Ta session a expiré. Reconnecte-toi pour reprendre la synchronisation."
              : (lastError ?? "Nouvelle tentative automatique toutes les 30 s.")
          }}
        </p>
        <p
          v-else
          class="m-0 text-xs text-stone-500"
        >
          Aucune sauvegarde envoyée pour l'instant.
        </p>
        <p
          v-if="user"
          class="m-0 text-xs text-stone-600"
        >
          Compte : {{ user }}
        </p>
      </div>
      <Loader2
        v-if="status === 'saving'"
        class="h-4 w-4 animate-spin text-amber-400"
        :stroke-width="1.8"
      />
    </div>

    <Button
      v-if="sessionExpired"
      variant="secondary"
      class="w-full justify-start gap-3 rounded-xl border-transparent bg-amber-500/10 p-4 font-bold text-amber-300 transition-all hover:bg-amber-500/20"
      @click="reconnect"
    >
      <LogIn
        class="h-5 w-5"
        :stroke-width="1.8"
      />
      <span>Se reconnecter</span>
    </Button>

    <Button
      variant="secondary"
      class="w-full justify-start gap-3 rounded-xl border-transparent bg-stone-800/30 p-4 font-bold text-amber-400 transition-all hover:bg-stone-800"
      :disabled="status === 'saving' || sessionExpired"
      @click="handleSync"
    >
      <RefreshCw
        class="h-5 w-5"
        :stroke-width="1.8"
      />
      <span>Sauvegarder maintenant</span>
    </Button>

    <p class="m-0 text-xs text-stone-600">
      Tes données sont stockées sur ton serveur personnel, protégées par ton compte Authentik. Une copie locale reste
      disponible hors ligne.
    </p>
  </section>
</template>

<script setup lang="ts">
import { CloudOff, CloudUpload, Loader2, LogIn, RefreshCw } from "@lucide/vue";
import { computed } from "vue";

import { useServerSync } from "../../composables/useServerSync";
import Button from "../ui/Button.vue";

const { status, lastSyncedAt, lastError, user, sessionExpired, flushNow, reconnect } = useServerSync();

const statusLabel = computed(() => {
  if (status.value === "saving") return "Sauvegarde…";
  if (status.value === "offline") return "Hors ligne";
  return "Synchronisé";
});

const syncLabel = computed(() => {
  if (!lastSyncedAt.value) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(lastSyncedAt.value);
});

const handleSync = () => {
  void flushNow();
};
</script>
