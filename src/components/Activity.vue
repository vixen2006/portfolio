<template>
  <section id="activity" aria-labelledby="activity-heading">
    <div class="k rv">06 / Activity</div>
    <h2 class="rv" id="activity-heading">Consistent output.</h2>

    <div class="stats rv activity-stats">
      <div>
        <b :class="{ 'skeleton-val': isLoading }">{{ displayCount }}</b>
        <span>contributions in the last year</span>
      </div>
      <div>
        <b>350+</b>
        <span>DSA problems solved</span>
      </div>
    </div>

    <div class="activity-card rv">
      <div class="activity-head">
        <span class="activity-label">
          {{ statusLabel }}
        </span>
        <div class="lk activity-link">
          <a
            href="https://github.com/vixen2006"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </div>
      </div>

      <div class="activity-scroll">
        <svg
          class="heatmap-svg"
          :class="{ 'is-loading': isLoading }"
          :width="svgWidth"
          :height="svgHeight"
          :viewBox="`0 0 ${svgWidth} ${svgHeight}`"
          role="img"
          :aria-label="ariaLabel"
        >
          <g
            v-for="(week, wi) in renderedWeeks"
            :key="wi"
            :transform="`translate(${wi * step}, 0)`"
          >
            <rect
              v-for="(day, di) in week"
              :key="day ? day.date : `empty-${wi}-${di}`"
              :y="di * step"
              :width="cellSize"
              :height="cellSize"
              rx="2"
              ry="2"
              :fill="isLoading || !hasData ? skeletonColor : levelColor(day ? day.level : 0)"
              :opacity="day ? 1 : 0"
            >
              <title v-if="day && hasData && !isLoading">{{ formatTooltip(day) }}</title>
            </rect>
          </g>
        </svg>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'

const API_URL = '/api/contributions'
const LEGACY_CACHE_KEY = 'vixxen_gh_contributions_v1'
const CACHE_KEY = 'vixxen_gh_contributions_v2'
const CACHE_TTL_MS = 60 * 60 * 1000
const TOTAL_WEEKS = 53

const cellSize = 11
const cellGap = 3
const step = cellSize + cellGap
const skeletonColor = 'rgba(255, 255, 255, 0.06)'

const LEVEL_COLORS = [
  'rgba(255, 255, 255, 0.06)',
  'rgba(169, 216, 255, 0.24)',
  'rgba(169, 216, 255, 0.48)',
  'rgba(169, 216, 255, 0.74)',
  '#a9d8ff'
]

function levelColor(level) {
  const idx = Math.max(0, Math.min(4, Number(level) || 0))
  return LEVEL_COLORS[idx]
}

function buildEmptyWeeks() {
  return Array.from({ length: TOTAL_WEEKS }, (_, wi) =>
    Array.from({ length: 7 }, (_, di) => ({
      date: `slot-${wi}-${di}`,
      contributionCount: 0,
      level: 0
    }))
  )
}

const isLoading = ref(true)
const totalContributions = ref(null)
const weeksData = ref([])

const hasData = computed(() =>
  typeof totalContributions.value === 'number' && weeksData.value.length > 0
)

const displayCount = computed(() =>
  isLoading.value || totalContributions.value === null ? '—' : totalContributions.value
)

const statusLabel = computed(() => {
  if (isLoading.value) return 'Loading contributions…'
  if (totalContributions.value === null) return 'Contributions unavailable'
  return `${totalContributions.value} contributions in the last year`
})

const ariaLabel = computed(() => {
  if (totalContributions.value === null) return 'GitHub contribution heatmap unavailable'
  return `${totalContributions.value} GitHub contributions in the last year`
})

const renderedWeeks = computed(() => {
  if (!weeksData.value.length) return buildEmptyWeeks()
  return weeksData.value.slice(-TOTAL_WEEKS).map(week => {
    const padded = week.slice(0, 7)
    while (padded.length < 7) padded.push(null)
    return padded
  })
})

const svgWidth = computed(() => {
  const colCount = Math.max(TOTAL_WEEKS, renderedWeeks.value.length)
  return colCount * step - cellGap
})
const svgHeight = 7 * step - cellGap

function formatTooltip(day) {
  const count = Number(day.contributionCount) || 0
  const label = count === 1 ? 'contribution' : 'contributions'
  return `${day.date}: ${count} ${label}`
}

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (
      parsed &&
      typeof parsed.timestamp === 'number' &&
      typeof parsed.totalContributions === 'number' &&
      Array.isArray(parsed.weeks) &&
      parsed.weeks.length > 0
    ) {
      return {
        ...parsed,
        isFresh: Date.now() - parsed.timestamp < CACHE_TTL_MS
      }
    }
  } catch {
    // Ignore storage errors
  }
  return null
}

function writeCache(total, weeks) {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        timestamp: Date.now(),
        totalContributions: total,
        weeks
      })
    )
  } catch {
    // Ignore storage errors
  }
}

async function loadContributions() {
  try {
    localStorage.removeItem(LEGACY_CACHE_KEY)
  } catch {
    // Ignore storage errors
  }

  const cached = readCache()
  if (cached && cached.isFresh) {
    totalContributions.value = cached.totalContributions
    weeksData.value = cached.weeks
    isLoading.value = false
    if (import.meta.env.DEV) {
      console.log('[Activity] GitHub totalContributions (cached):', cached.totalContributions)
    }
    return
  }

  try {
    const res = await fetch(API_URL)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()

    if (
      typeof data?.totalContributions !== 'number' ||
      !Array.isArray(data?.weeks) ||
      !data.weeks.length
    ) {
      throw new Error('Invalid contributions payload')
    }

    totalContributions.value = data.totalContributions
    weeksData.value = data.weeks
    writeCache(data.totalContributions, data.weeks)

    if (import.meta.env.DEV) {
      console.log(`[Activity] GitHub totalContributions (${data.source || 'api'}):`, data.totalContributions)
    }
  } catch (err) {
    if (import.meta.env.DEV) {
      console.warn('[Activity] Contributions fetch failed:', err)
    }
    // Fall back to last good cached value instead of showing 0 or a stale hardcoded number
    if (cached) {
      totalContributions.value = cached.totalContributions
      weeksData.value = cached.weeks
    } else {
      totalContributions.value = null
      weeksData.value = []
    }
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  loadContributions()
})
</script>

<style scoped>
.activity-stats {
  margin-top: 0.4rem;
}

.skeleton-val {
  opacity: 0.45;
  animation: activityPulse 1.4s ease-in-out infinite;
}

.activity-card {
  margin-top: 2rem;
  max-width: 820px;
  padding: 1.4rem 1.5rem;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.02);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.activity-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.activity-label {
  font: 400 0.72rem 'JetBrains Mono', monospace;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--mute);
}

.activity-link {
  margin-top: 0;
}

.activity-scroll {
  width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  padding-bottom: 0.25rem;
}

.heatmap-svg {
  display: block;
  flex-shrink: 0;
}

.heatmap-svg.is-loading {
  animation: activityPulse 1.4s ease-in-out infinite;
}

@keyframes activityPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}

@media (max-width: 800px) {
  .activity-card {
    padding: 1.1rem 1rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .skeleton-val,
  .heatmap-svg.is-loading {
    animation: none;
  }
}
</style>
