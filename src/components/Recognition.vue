<template>
  <section id="wins" aria-labelledby="wins-heading">
    <div class="k rv">05 / Wins</div>
    <h2 class="rv" id="wins-heading">Wins along the way.</h2>
    <div id="tr">
      <div
        v-for="(item, i) in winsData"
        :key="`${item.rank}-${item.event}`"
        class="tr rv"
      >
        <div class="k">{{ String(i + 1).padStart(2, '0') }}</div>
        <div class="win-line">
          <b class="win-rank">{{ item.rank }}</b>, {{ item.event }}
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
const winsData = [
  { rank: '1st Place', event: 'DTU Cryptoforge Invictus 2026' },
  { rank: '3rd Place', event: 'IIT Roorkee MarketSphere (800+ teams)' },
  { rank: 'Finalist', event: 'HackCBS 8.0' },
  { rank: 'Finalist', event: 'HackCBS 9.0' },
  { rank: 'Top 20', event: 'IIT Roorkee Ideastorm (800+ teams)' },
  { rank: 'Top 20', event: 'PRODUCATHON (800+ teams)' }
]
</script>

<style scoped>
.win-line {
  font-size: 1.2rem;
  font-weight: 300;
  letter-spacing: -0.02em;
  color: var(--ink);
}

.win-rank {
  font-weight: 600;
  color: var(--ink);
}
</style>
