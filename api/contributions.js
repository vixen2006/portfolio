const GITHUB_LOGIN = 'vixen2006'
const GITHUB_GRAPHQL_URL = 'https://api.github.com/graphql'
const GITHUB_PUBLIC_CALENDAR_URL = `https://github.com/users/${GITHUB_LOGIN}/contributions`
const ONE_HOUR_SECONDS = 3600

const CONTRIBUTIONS_QUERY = `
  query($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }
`

// Simple in-memory cache per warm serverless instance (1 hour)
let memoryCache = {
  timestamp: 0,
  payload: null
}

function buildLevelMapper(counts) {
  const nonZero = counts.filter(c => c > 0).sort((a, b) => a - b)
  if (!nonZero.length) return () => 0
  const q1 = nonZero[Math.floor((nonZero.length - 1) * 0.25)]
  const q2 = nonZero[Math.floor((nonZero.length - 1) * 0.5)]
  const q3 = nonZero[Math.floor((nonZero.length - 1) * 0.75)]
  return count => {
    if (!count || count <= 0) return 0
    if (count <= q1) return 1
    if (count <= q2) return 2
    if (count <= q3) return 3
    return 4
  }
}

async function fetchFromGraphQL(token) {
  const response = await fetch(GITHUB_GRAPHQL_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'vixxen-portfolio'
    },
    body: JSON.stringify({
      query: CONTRIBUTIONS_QUERY,
      variables: { login: GITHUB_LOGIN }
    })
  })

  if (!response.ok) {
    const errorText = await response.text()
    const msg = `GitHub GraphQL HTTP ${response.status} ${response.statusText}: ${errorText.slice(0, 300)}`
    throw new Error(msg)
  }

  const json = await response.json()
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${json.errors[0].message || 'Unknown error'}`)
  }

  const calendar = json?.data?.user?.contributionsCollection?.contributionCalendar
  if (!calendar || !Array.isArray(calendar.weeks)) {
    throw new Error('GitHub GraphQL returned invalid contribution calendar payload')
  }

  const allCounts = []
  for (const week of calendar.weeks) {
    for (const day of week.contributionDays || []) {
      allCounts.push(day.contributionCount)
    }
  }
  const mapCountToLevel = buildLevelMapper(allCounts)

  const weeks = calendar.weeks.slice(-53).map(week =>
    (week.contributionDays || []).map(day => ({
      date: day.date,
      contributionCount: day.contributionCount,
      level: mapCountToLevel(day.contributionCount)
    }))
  )

  return {
    login: GITHUB_LOGIN,
    source: 'graphql',
    totalContributions: calendar.totalContributions,
    weeks,
    fetchedAt: new Date().toISOString()
  }
}

function parseAttr(tag, name) {
  const match = tag.match(new RegExp(`${name}="([^"]*)"`))
  return match ? match[1] : null
}

async function fetchFromGitHubPublicCalendar() {
  const response = await fetch(GITHUB_PUBLIC_CALENDAR_URL, {
    headers: {
      'User-Agent': 'vixxen-portfolio',
      Accept: 'text/html'
    }
  })

  if (!response.ok) {
    throw new Error(`GitHub public calendar HTTP ${response.status} ${response.statusText}`)
  }

  const html = await response.text()

  const tooltipCounts = new Map()
  const tipRegex = /<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g
  let tipMatch
  while ((tipMatch = tipRegex.exec(html)) !== null) {
    const id = tipMatch[1]
    const text = tipMatch[2].trim()
    const numMatch = text.match(/^([\d,]+)\s+contribution/i)
    tooltipCounts.set(id, numMatch ? Number(numMatch[1].replace(/,/g, '')) : 0)
  }

  const cells = []
  const tdRegex = /<td[^>]*class="[^"]*ContributionCalendar-day[^"]*"[^>]*>/g
  let tdMatch
  while ((tdMatch = tdRegex.exec(html)) !== null) {
    const tag = tdMatch[0]
    const date = parseAttr(tag, 'data-date')
    const id = parseAttr(tag, 'id')
    const levelRaw = parseAttr(tag, 'data-level')
    if (!date) continue
    cells.push({
      date,
      contributionCount: (id && tooltipCounts.get(id)) || 0,
      level: Math.max(0, Math.min(4, Number(levelRaw) || 0))
    })
  }

  if (!cells.length) {
    throw new Error('Could not parse day cells from GitHub public contributions page')
  }

  // Sort chronologically and group into Sunday..Saturday week columns
  cells.sort((a, b) => a.date.localeCompare(b.date))
  const weeks = []
  let current = []
  const firstDate = new Date(`${cells[0].date}T00:00:00Z`)
  const leading = Number.isNaN(firstDate.getTime()) ? 0 : firstDate.getUTCDay()
  for (let i = 0; i < leading; i++) current.push(null)

  for (const day of cells) {
    current.push(day)
    if (current.length === 7) {
      weeks.push(current)
      current = []
    }
  }
  if (current.length) weeks.push(current)

  const totalMatch = html.match(/([\d,]+)\s+contributions?\s+in the last year/i)
  const parsedSum = cells.reduce((sum, d) => sum + d.contributionCount, 0)
  const totalContributions = totalMatch
    ? Number(totalMatch[1].replace(/,/g, ''))
    : parsedSum

  return {
    login: GITHUB_LOGIN,
    source: 'github-public-calendar',
    totalContributions,
    weeks: weeks.slice(-53),
    fetchedAt: new Date().toISOString()
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const now = Date.now()
  if (memoryCache.payload && now - memoryCache.timestamp < ONE_HOUR_SECONDS * 1000) {
    res.setHeader('Cache-Control', `s-maxage=${ONE_HOUR_SECONDS}, stale-while-revalidate=86400`)
    return res.status(200).json(memoryCache.payload)
  }

  const token = process.env.GITHUB_TOKEN
  let payload = null

  if (token) {
    try {
      payload = await fetchFromGraphQL(token)
    } catch (err) {
      console.error('[contributions] GraphQL fetch failed:', err.message)
    }
  } else {
    console.warn('[contributions] GITHUB_TOKEN is not set; using GitHub public contributions endpoint instead of GraphQL.')
  }

  if (!payload) {
    try {
      payload = await fetchFromGitHubPublicCalendar()
    } catch (err) {
      console.error('[contributions] Public calendar fallback failed:', err.message)
      if (memoryCache.payload) {
        res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=86400')
        return res.status(200).json({ ...memoryCache.payload, stale: true })
      }
      return res.status(502).json({
        error: 'Unable to fetch GitHub contributions',
        reason: err.message
      })
    }
  }

  memoryCache = { timestamp: now, payload }
  res.setHeader('Cache-Control', `s-maxage=${ONE_HOUR_SECONDS}, stale-while-revalidate=86400`)
  return res.status(200).json(payload)
}
