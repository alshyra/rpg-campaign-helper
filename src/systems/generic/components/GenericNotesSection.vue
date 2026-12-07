<template>
  <div class="grid gap-6">
    <div class="flex items-center justify-between px-2">
      <h2 class="m-0 font-(family-name:--serif) text-2xl italic text-amber-100">Journal</h2>
      <IconButton
        square
        class="rounded-full p-2 transition-all"
        :class="showAddForm ? 'bg-red-500/20 text-red-500 rotate-45' : 'bg-amber-500/10 text-amber-500'"
        @click="toggleAddForm"
      >
        <Plus
          class="h-6 w-6"
          :stroke-width="2.2"
        />
      </IconButton>
    </div>

    <section
      v-if="showAddForm"
      class="grid gap-4 rounded-3xl border border-amber-500/30 bg-stone-900/80 p-6"
    >
      <div class="flex items-center justify-between">
        <h3 class="m-0 text-[10px] font-black uppercase tracking-widest text-amber-400">Nouvelle entrée</h3>
        <IconButton
          ghost
          square
          class="h-8 w-8 p-0 text-stone-500 hover:text-white"
          @click="showAddForm = false"
        >
          <X
            class="h-4 w-4"
            :stroke-width="2"
          />
        </IconButton>
      </div>
      <MarkdownEditor
        submit-label="SCELLER LA NOTE"
        require-content
        @submit="submitNote"
        @cancel="showAddForm = false"
      />
    </section>

    <div
      v-if="notes.length === 0"
      class="rounded-3xl border-2 border-dashed border-white/5 py-12 text-center text-stone-600"
    >
      <BookOpen
        class="mx-auto mb-2 h-12 w-12 opacity-20"
        :stroke-width="1.2"
      />
      <p class="text-sm italic">Le journal est vide... Commence à écrire l'histoire.</p>
    </div>

    <div
      v-else
      class="grid gap-6"
    >
      <div
        v-for="note in notes"
        :key="note.id"
        class="group relative border-l border-amber-600/30 pl-6"
      >
        <div
          class="absolute -left-3.5 top-1.5 flex gap-1 opacity-0 transition-all group-hover:opacity-100"
        >
          <IconButton
            square
            class="h-7 w-7 rounded-full border-white/10 bg-stone-900/80 p-0 text-stone-500 hover:bg-white/5 hover:text-amber-400!"
            aria-label="Modifier cette note"
            @click="startEdit(note.id)"
          >
            <Pencil
              class="h-3.5 w-3.5"
              :stroke-width="1.8"
            />
          </IconButton>
          <IconButton
            square
            class="h-7 w-7 rounded-full border-white/10 bg-stone-900/80 p-0 text-stone-600 hover:bg-white/5 hover:text-red-500!"
            aria-label="Supprimer cette note"
            @click="removeNote(note.id)"
          >
            <X
              class="h-3.5 w-3.5"
              :stroke-width="1.8"
            />
          </IconButton>
        </div>

        <template v-if="editingId === note.id">
          <MarkdownEditor
            :initial-title="note.title"
            :initial-content="note.content"
            submit-label="METTRE À JOUR"
            @submit="(payload) => saveEdit(note.id, payload)"
            @cancel="editingId = null"
          />
        </template>
        <template v-else>
          <span class="font-mono text-[10px] uppercase text-stone-500">{{ note.createdAt }}</span>
          <h4 class="m-0 mt-0.5 font-(family-name:--serif) text-lg text-amber-200">
            {{ note.title }}
          </h4>
          <div class="mt-2">
            <MarkdownContent :content="note.content" />
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BookOpen, Pencil, Plus, X } from "@lucide/vue";
import { computed, ref } from "vue";

import IconButton from "../../../components/ui/IconButton.vue";
import MarkdownContent from "../../../components/notes/MarkdownContent.vue";
import MarkdownEditor from "../../../components/notes/MarkdownEditor.vue";
import { useCharacterStore } from "../../../stores/character";
import type { GenericSystemData } from "../types";

const characterStore = useCharacterStore();
const systemData = computed(() => characterStore.getSystemData<GenericSystemData>());

const notes = computed(() => systemData.value?.notes ?? []);
const showAddForm = ref(false);
const editingId = ref<string | null>(null);

const toggleAddForm = () => {
  showAddForm.value = !showAddForm.value;
  if (showAddForm.value) editingId.value = null;
};

const startEdit = (id: string) => {
  showAddForm.value = false;
  editingId.value = id;
};

const setNotes = (next: GenericSystemData["notes"]) => {
  characterStore.updateSystemData<GenericSystemData>({ notes: next });
};

const submitNote = ({ title, content }: { title: string; content: string }) => {
  const note = {
    id: `note-${Math.random().toString(36).slice(2, 10)}`,
    title,
    content,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  setNotes([note, ...(systemData.value?.notes ?? [])]);
  showAddForm.value = false;
};

const saveEdit = (id: string, { title, content }: { title: string; content: string }) => {
  setNotes(notes.value.map((note) => (note.id === id ? { ...note, title, content } : note)));
  editingId.value = null;
};

const removeNote = (id: string) => {
  setNotes(notes.value.filter((note) => note.id !== id));
};
</script>
