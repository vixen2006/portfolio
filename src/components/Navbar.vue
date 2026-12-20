<template>
  <nav aria-label="Primary navigation">
    <a href="#hero" class="nav-brand"><b>VIXXEN</b></a>
    <div class="nav-links">
      <a
        v-for="item in navItems"
        :key="item.id"
        :href="`#${item.id}`"
        class="nav-link"
        :class="{ active: activeSection === item.id }"
      >
        {{ item.label }}
      </a>
    </div>
  </nav>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const navItems = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'publications', label: 'Publications' },
  { id: 'work', label: 'Projects' },
  { id: 'wins', label: 'Wins' },
  { id: 'activity', label: 'Activity' },
  { id: 'stack', label: 'Tools' },
  { id: 'contact', label: 'Contact' }
]

const activeSection = ref('')
let observer = null

onMounted(() => {
  const sections = navItems
    .map(item => document.getElementById(item.id))
    .filter(Boolean)

  if (!sections.length) return

  observer = new IntersectionObserver(
    entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)

      if (visible.length) {
        activeSection.value = visible[0].target.id
      }
    },
    {
      rootMargin: '-30% 0px -55% 0px',
      threshold: [0, 0.25, 0.5]
    }
  )

  sections.forEach(section => observer.observe(section))
})

onUnmounted(() => {
  if (observer) observer.disconnect()
})
</script>

<style scoped>
.nav-brand {
  color: inherit;
  text-decoration: none;
  flex-shrink: 0;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 1.1rem;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.nav-link {
  color: var(--mute);
  text-decoration: none;
  transition: color 0.2s ease;
  white-space: nowrap;
}

.nav-link:hover,
.nav-link.active {
  color: var(--ink);
}

@media (max-width: 720px) {
  .nav-links {
    display: none;
  }
}
</style>
