<template>
  <div
    class="dice-face"
    :class="[`dice-face--${size}`, { 'dice-face--rolling': rolling }]"
    role="img"
    :aria-label="`Dé : ${value ?? '?'}`"
  >
    <span
      v-for="(pip, index) in pips"
      :key="index"
      class="dice-face__cell"
    >
      <span
        v-if="pip"
        class="dice-face__pip"
      ></span>
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    value: number | null;
    size?: "sm" | "lg";
    rolling?: boolean;
  }>(),
  { size: "lg", rolling: false },
);

const LAYOUTS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const pips = computed(() => {
  const filled = props.value ? (LAYOUTS[props.value] ?? []) : [];
  return Array.from({ length: 9 }, (_, index) => filled.includes(index));
});
</script>

<style scoped>
.dice-face {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(3, 1fr);
  gap: 0.2rem;
  border-radius: 1rem;
  border: 1px solid rgb(221 187 123 / 0.25);
  background: linear-gradient(145deg, rgba(41, 32, 24, 0.95), rgba(18, 13, 10, 0.95));
  /* Pas de padding/gap en % : ils se résolvent contre la largeur du parent,
     pas celle du dé (la grille tombait à 0px et les points étaient invisibles). */
  padding: 0.5rem;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.06),
    0 12px 28px rgb(0 0 0 / 0.45);
  transition: transform 120ms ease;
}

.dice-face--lg {
  width: 5.5rem;
  height: 5.5rem;
}

.dice-face--sm {
  width: 1.9rem;
  height: 1.9rem;
  border-radius: 0.45rem;
  padding: 0.16rem;
  gap: 0.08rem;
}

.dice-face--rolling {
  animation: dice-shake 260ms ease-in-out infinite;
}

.dice-face__cell {
  display: grid;
  place-items: center;
}

.dice-face__pip {
  width: 74%;
  aspect-ratio: 1;
  border-radius: 999px;
  background: #f3cf8b;
  box-shadow: 0 0 8px rgb(243 207 139 / 0.35);
}

.dice-face--sm .dice-face__pip {
  width: 80%;
}

@keyframes dice-shake {
  0%,
  100% {
    transform: rotate(-6deg) translateY(0);
  }
  50% {
    transform: rotate(6deg) translateY(-2px);
  }
}
</style>
