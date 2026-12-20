<template>
  <section id="publications" aria-labelledby="publications-heading">
    <div class="k rv">03 / Publications</div>
    <h2 class="rv" id="publications-heading">Publications.</h2>

    <div
      v-for="(pub, i) in publications"
      :key="pub.title || `${pub.venue}-${i}`"
      class="xp rv"
      :style="i === publications.length - 1 ? { borderBottom: '1px solid var(--line)' } : undefined"
    >
      <div class="d">{{ pub.status }}</div>
      <div>
        <h3>{{ pub.title || pub.venue }}</h3>
        <p v-if="pub.title && pub.venue" class="role">{{ pub.venue }}</p>
        <p v-if="pub.authors" class="desc">{{ pub.authors }}</p>
        <div class="xp-tags">
          <span v-if="pub.type">{{ pub.type }}</span>
          <span v-if="pub.expectedIndexing">{{ pub.expectedIndexing }}</span>
        </div>
        <div v-if="pub.link" class="xp-sublinks">
          <a
            :href="pub.link"
            target="_blank"
            rel="noopener noreferrer"
          >Paper</a>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { publications } from '../data/publications.js'
</script>
