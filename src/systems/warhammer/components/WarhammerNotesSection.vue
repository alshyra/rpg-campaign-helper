<template>
  <article class="rounded-2xl border border-white/5 bg-stone-900/40 p-4">
    <div class="mb-3 flex items-center justify-between">
      <h3 class="m-0 text-[10px] font-black uppercase tracking-widest text-amber-500">Notes</h3>
      <IconButton
        square
        class="rounded-full p-2"
        :class="showForm ? 'bg-red-500/20 text-red-500 rotate-45' : 'bg-amber-500/10 text-amber-500'"
        @click="showForm = !showForm"
      >
        <Plus
          class="h-5 w-5"
          :stroke-width="2.2"
        />
      </IconButton>
    </div>

    <div
      v-if="showForm"
      class="mb-4"
    >
      <MarkdownEditor
        submit-label="Ajouter"
        @submit="addNote"
        @cancel="showForm = false"
      />
    </div>

    <div
      v-if="notes.length === 0"
      class="py-4 text-center text-xs italic text-stone-600"
    >
      Aucune note
    </div>

    <div
      v-else
      class="grid gap-2"
    >
      <div
        v-for="note in notes"
        :key="note.id"
        class="group rounded-xl border border-white/5 bg-black/30 p-3"
      >
        <div
          v-if="editingId === note.id"
          class="grid gap-2"
        >
          <MarkdownEditor
            :initial-title="note.title"
            :initial-content="note.content"
            submit-label="Mettre à jour"
            @submit="(payload) => saveEdit(note.id, payload)"
            @cancel="editingId = null"
          />
        </div>
        <div
          v-else
          class="flex items-start justify-between gap-2"
        >
          <div class="min-w-0 flex-1">
            <h4
              v-if="note.title"
              class="m-0 font-bold text-amber-100"
            >
              {{ note.title }}
            </h4>
            <div class="mt-1">
              <MarkdownContent :content="note.content" />
            </div>
          </div>
          <div class="flex shrink-0 gap-1 opacity-0 transition-all group-hover:opacity-100">
            <IconButton
              square
              ghost
              class="h-6 w-6 p-0 text-stone-600 hover:text-amber-400!"
              aria-label="Modifier cette note"
              @click="editingId = note.id"
            >
              <Pencil class="h-3.5 w-3.5" />
            </IconButton>
            <IconButton
              square
              ghost
              class="h-6 w-6 p-0 text-stone-600 hover:text-red-500!"
              aria-label="Supprimer cette note"
              @click="removeNote(note.id)"
            >
              <X class="h-3.5 w-3.5" />
            </IconButton>
          </div>
        </div>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { Pencil, Plus, X } from "@lucide/vue";
import { storeToRefs } from "pinia";
import { computed, ref } from "vue";

import IconButton from "../../../components/ui/IconButton.vue";
import MarkdownContent from "../../../components/notes/MarkdownContent.vue";
import MarkdownEditor from "../../../components/notes/MarkdownEditor.vue";
import { useCharacterStore } from "../../../stores/character";

const characterStore = useCharacterStore();
const { state } = storeToRefs(characterStore);
const notes = computed(() => state.value?.notes ?? []);

const showForm = ref(false);
const editingId = ref<string | null>(null);

const addNote = ({ title, content }: { title: string; content: string }) => {
  characterStore.addNote({ title, content });
  showForm.value = false;
};

const saveEdit = (id: string, patch: { title: string; content: string }) => {
  characterStore.updateNote(id, patch);
  editingId.value = null;
};

const removeNote = (id: string) => {
  characterStore.removeNote(id);
};
</script>
