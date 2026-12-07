<template>
  <div
    class="markdown-content"
    v-html="html"
  ></div>
</template>

<script setup lang="ts">
import DOMPurify from "dompurify";
import { marked } from "marked";
import { computed } from "vue";

const props = defineProps<{ content: string }>();

// GFM + sauts de ligne simples (les notes de table sont écrites au fil de la plume).
marked.setOptions({ gfm: true, breaks: true });

const html = computed(() =>
  DOMPurify.sanitize(marked.parse(props.content ?? "") as string, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ["target", "rel"],
  }),
);
</script>

<style scoped>
.markdown-content {
  color: var(--text-soft, #c8bfae);
  font-size: 0.875rem;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.markdown-content :deep(> :first-child) {
  margin-top: 0;
}

.markdown-content :deep(> :last-child) {
  margin-bottom: 0;
}

.markdown-content :deep(p) {
  margin: 0.5em 0;
}

.markdown-content :deep(h1),
.markdown-content :deep(h2),
.markdown-content :deep(h3),
.markdown-content :deep(h4) {
  margin: 0.9em 0 0.35em;
  font-family: var(--serif, ui-serif, Georgia, serif);
  color: #fcd9a0;
  line-height: 1.25;
}

.markdown-content :deep(h1) {
  font-size: 1.35em;
}

.markdown-content :deep(h2) {
  font-size: 1.2em;
}

.markdown-content :deep(h3) {
  font-size: 1.08em;
}

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  margin: 0.4em 0;
  padding-left: 1.25em;
}

.markdown-content :deep(ul) {
  list-style: disc;
}

.markdown-content :deep(ol) {
  list-style: decimal;
}

.markdown-content :deep(li) {
  margin: 0.15em 0;
}

.markdown-content :deep(li::marker) {
  color: rgb(217 119 6 / 0.8);
}

.markdown-content :deep(strong) {
  color: #f5e6c8;
  font-weight: 700;
}

.markdown-content :deep(em) {
  color: #e7dcc4;
}

.markdown-content :deep(a) {
  color: #fbbf24;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.markdown-content :deep(code) {
  border-radius: 0.35rem;
  background: rgb(255 255 255 / 0.06);
  padding: 0.1em 0.35em;
  font-family: var(--mono, ui-monospace, SFMono-Regular, monospace);
  font-size: 0.92em;
  color: #fcd34d;
}

.markdown-content :deep(pre) {
  margin: 0.6em 0;
  overflow-x: auto;
  border-radius: 0.75rem;
  background: rgb(0 0 0 / 0.35);
  padding: 0.75rem 0.9rem;
}

.markdown-content :deep(pre code) {
  background: none;
  padding: 0;
  color: #e7e1d3;
}

.markdown-content :deep(blockquote) {
  margin: 0.6em 0;
  border-left: 2px solid rgb(217 119 6 / 0.5);
  padding-left: 0.8em;
  color: #b8ad99;
  font-style: italic;
}

.markdown-content :deep(hr) {
  margin: 1em 0;
  border: 0;
  border-top: 1px solid rgb(255 255 255 / 0.1);
}

.markdown-content :deep(table) {
  width: 100%;
  margin: 0.6em 0;
  border-collapse: collapse;
  font-size: 0.95em;
}

.markdown-content :deep(th),
.markdown-content :deep(td) {
  border: 1px solid rgb(255 255 255 / 0.1);
  padding: 0.3em 0.5em;
  text-align: left;
}

.markdown-content :deep(th) {
  background: rgb(255 255 255 / 0.04);
  color: #f5e6c8;
}
</style>
