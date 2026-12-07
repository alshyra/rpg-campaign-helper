<template>
  <form
    class="grid gap-3"
    @submit.prevent="handleSubmit"
  >
    <FormField
      v-model="title"
      placeholder="Titre..."
    />

    <div class="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest">
      <button
        type="button"
        class="rounded-full px-3 py-1 transition-colors"
        :class="mode === 'write' ? 'bg-amber-500/15 text-amber-400' : 'text-stone-500 hover:text-stone-300'"
        @click="mode = 'write'"
      >
        Écrire
      </button>
      <button
        type="button"
        class="rounded-full px-3 py-1 transition-colors"
        :class="mode === 'preview' ? 'bg-amber-500/15 text-amber-400' : 'text-stone-500 hover:text-stone-300'"
        @click="mode = 'preview'"
      >
        Aperçu
      </button>
      <span class="ml-auto normal-case tracking-normal text-stone-600">Markdown supporté</span>
    </div>

    <FormField
      v-if="mode === 'write'"
      v-model="content"
      type="textarea"
      rows="8"
      placeholder="Contenu... (**gras**, - liste, # titre)"
    />
    <div
      v-else
      class="min-h-32 rounded-xl border border-[rgba(221,187,123,0.16)] bg-[rgba(13,10,8,0.82)] px-3 py-[10px]"
    >
      <MarkdownContent
        v-if="content.trim()"
        :content="content"
      />
      <p
        v-else
        class="m-0 text-sm italic text-stone-600"
      >
        Rien à prévisualiser.
      </p>
    </div>

    <div class="flex items-center gap-2">
      <Button
        variant="primary"
        type="submit"
        class="flex-1 gap-2 py-3 font-black text-black transition-all hover:bg-amber-500 active:scale-[0.98]"
        :disabled="!canSubmit"
      >
        <Save
          class="h-5 w-5"
          :stroke-width="1.8"
        />
        {{ submitLabel }}
      </Button>
      <Button
        variant="secondary"
        type="button"
        class="px-4 py-3"
        @click="emit('cancel')"
      >
        Annuler
      </Button>
    </div>
  </form>
</template>

<script setup lang="ts">
import { Save } from "@lucide/vue";
import { computed, ref, watch } from "vue";

import Button from "../ui/Button.vue";
import FormField from "../ui/FormField.vue";
import MarkdownContent from "./MarkdownContent.vue";

const props = withDefaults(
  defineProps<{
    initialTitle?: string;
    initialContent?: string;
    submitLabel?: string;
    requireContent?: boolean;
  }>(),
  {
    initialTitle: "",
    initialContent: "",
    submitLabel: "Enregistrer",
    requireContent: false,
  },
);

const emit = defineEmits<{
  submit: [payload: { title: string; content: string }];
  cancel: [];
}>();

const title = ref(props.initialTitle);
const content = ref(props.initialContent);
const mode = ref<"write" | "preview">("write");

watch(
  () => [props.initialTitle, props.initialContent],
  ([nextTitle, nextContent]) => {
    title.value = nextTitle;
    content.value = nextContent;
  },
);

const canSubmit = computed(
  () => title.value.trim().length > 0 && (!props.requireContent || content.value.trim().length > 0),
);

const handleSubmit = () => {
  if (!canSubmit.value) return;
  emit("submit", { title: title.value.trim(), content: content.value.trim() });
  // Le parent remonte de nouvelles valeurs initiales ; sinon on repart à vide.
  if (props.initialTitle === "" && props.initialContent === "") {
    title.value = "";
    content.value = "";
    mode.value = "write";
  }
};
</script>
