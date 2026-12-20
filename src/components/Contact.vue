<template>
  <section id="contact" class="ct" aria-labelledby="contact-heading">
    <div class="k rv">08 / Contact</div>
    <h2 class="rv" id="contact-heading">Let’s build something fast.</h2>
    <div class="ln rv">
      <span class="email-row">
        <span class="email-label">EMAIL:</span>
        <button
          type="button"
          class="email-btn"
          :aria-label="copied ? 'Email address copied' : 'Copy email address'"
          @click="copyEmail"
        >
          <span class="email-text">{{ email }}</span>
          <span v-if="copied" class="copied-badge" role="status" aria-live="polite">Copied</span>
        </button>
      </span>
      <a
        v-for="link in contactLinks"
        :key="link.name"
        :href="link.url"
        target="_blank"
        rel="noopener noreferrer"
      >
        {{ link.name }}
      </a>
    </div>
    <small class="k rv">
      VAISHNAVI TRIVEDI (VIXXEN) · Delhi, India
    </small>
  </section>
</template>

<script setup>
import { ref, onUnmounted } from 'vue'

const email = 'vixen2006triv@gmail.com'
const copied = ref(false)
let resetTimer = null

const contactLinks = [
  { name: 'GitHub', url: 'https://github.com/vixen2006' },
  { name: 'LinkedIn', url: 'https://www.linkedin.com/in/vaishnavi-trivedi-ab8b3434a/' },
  { name: 'LeetCode', url: 'https://leetcode.com/u/vixen2006/' },
  { name: 'X', url: 'https://x.com/nav_trivedi' },
  { name: 'Resume', url: 'https://drive.google.com/file/d/1hCAr7vJsNvO2MNrxGZbUtn1NAHUqjshX/view?usp=drive_link' }
]

function fallbackCopy(text) {
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.top = '-9999px'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  document.body.removeChild(textarea)
  return ok
}

async function copyEmail() {
  let success = false
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(email)
      success = true
    } catch {
      success = fallbackCopy(email)
    }
  } else {
    success = fallbackCopy(email)
  }

  if (success) {
    copied.value = true
    if (resetTimer) clearTimeout(resetTimer)
    resetTimer = setTimeout(() => {
      copied.value = false
    }, 2000)
  }
}

onUnmounted(() => {
  if (resetTimer) clearTimeout(resetTimer)
})
</script>

<style scoped>
.email-row {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: center;
  column-gap: 1ch;
  row-gap: 0.3rem;
  max-width: 100%;
}

.email-label {
  font: 400 0.72rem 'JetBrains Mono', monospace;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--mute);
  user-select: text;
}

.email-btn {
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--line);
  padding: 0 0 0.3rem 0;
  color: var(--ink);
  font: 400 0.8rem 'JetBrains Mono', monospace;
  letter-spacing: 0.14em;
  cursor: pointer;
  transition: border-color 0.3s;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  user-select: text;
  -webkit-user-select: text;
}

.email-btn:hover,
.email-btn:focus-visible {
  border-color: #fff;
  outline: none;
}

.email-text {
  user-select: text;
  -webkit-user-select: text;
}

.copied-badge {
  font-size: 0.68rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--mute);
}
</style>
