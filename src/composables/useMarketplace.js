import { computed, ref, watch } from 'vue'
import { seedItems, seedReviews, seedVillagers } from '../data/seedData'
import { loadState, saveState } from '../services/storage'

const initialState = loadState({
  items: seedItems,
  villagers: seedVillagers,
  reviews: seedReviews
})

export function useMarketplace() {
  const items = ref(initialState.items)
  const villagers = ref(initialState.villagers)
  const reviews = ref(initialState.reviews)
  const leaderboardPeriod = ref('all')

  watch(
    [items, villagers, reviews],
    () => {
      saveState({
        items: items.value,
        villagers: villagers.value,
        reviews: reviews.value
      })
    },
    { deep: true }
  )

  const completedItems = computed(() => items.value.filter((item) => item.status === '已换出'))

  const marketStats = computed(() => ({
    listed: items.value.length,
    available: items.value.filter((item) => item.status === '可交换').length,
    completed: completedItems.value.length,
    reviewCount: reviews.value.length
  }))

  function getPeriodRange(period) {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    if (period === 'week') {
      const day = today.getDay()
      const mondayOffset = day === 0 ? -6 : 1 - day
      const monday = new Date(today)
      monday.setDate(monday.getDate() + mondayOffset)
      return { start: monday, end: now }
    }
    if (period === 'month') {
      const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      return { start: firstOfMonth, end: now }
    }
    return null
  }

  function isInPeriod(dateStr, range) {
    if (!range) return true
    const d = new Date(dateStr)
    return d >= range.start && d <= range.end
  }

  const leaderboard = computed(() => {
    const range = getPeriodRange(leaderboardPeriod.value)

    return villagers.value
      .map((villager) => {
        const periodCompleted = completedItems.value.filter(
          (item) => item.ownerId === villager.id && isInPeriod(item.completedAt, range)
        )
        const periodSuccessCount = periodCompleted.length

        const receivedReviews = reviews.value.filter(
          (review) => review.toVillagerId === villager.id && isInPeriod(review.createdAt, range)
        )
        const averageRating = average(receivedReviews.map((review) => review.rating))
        const goodRate =
          receivedReviews.length === 0
            ? 0
            : receivedReviews.filter((review) => review.rating >= 4).length / receivedReviews.length
        const effectiveSuccessCount = leaderboardPeriod.value === 'all' ? villager.successCount : periodSuccessCount
        const score = effectiveSuccessCount * 10 + goodRate * 20 + averageRating * 4

        return {
          ...villager,
          successCount: effectiveSuccessCount,
          averageRating,
          goodRate,
          score
        }
      })
      .sort((a, b) => b.score - a.score)
  })

  function addItem(payload) {
    const owner = villagers.value.find((villager) => villager.id === payload.ownerId)
    const created = {
      ...payload,
      id: `item-${crypto.randomUUID()}`,
      village: owner?.village ?? payload.village,
      status: '可交换',
      createdAt: new Date().toISOString().slice(0, 10)
    }

    items.value = [created, ...items.value]
    return created
  }

  function updateItemStatus(itemId, status) {
    items.value = items.value.map((item) => {
      if (item.id !== itemId) return item

      if (item.status !== '已换出' && status === '已换出') {
        incrementSuccess(item.ownerId)
      }

      return { ...item, status, completedAt: status === '已换出' ? new Date().toISOString().slice(0, 10) : item.completedAt }
    })
  }

  function addReview(payload) {
    const item = items.value.find((candidate) => candidate.id === payload.itemId)
    if (!item) return

    reviews.value = [
      {
        ...payload,
        id: `review-${crypto.randomUUID()}`,
        toVillagerId: item.ownerId,
        createdAt: new Date().toISOString().slice(0, 10)
      },
      ...reviews.value
    ]
  }

  function getOwner(ownerId) {
    return villagers.value.find((villager) => villager.id === ownerId)
  }

  function getItemAverageRating(itemId) {
    return average(reviews.value.filter((review) => review.itemId === itemId).map((review) => review.rating))
  }

  function incrementSuccess(villagerId) {
    villagers.value = villagers.value.map((villager) => {
      if (villager.id !== villagerId) return villager
      return { ...villager, successCount: villager.successCount + 1 }
    })
  }

  return {
    items,
    villagers,
    reviews,
    addItem,
    addReview,
    updateItemStatus,
    getOwner,
    getItemAverageRating,
    leaderboard,
    leaderboardPeriod,
    marketStats
  }
}

function average(values) {
  if (!values.length) return 0
  return Number((values.reduce((total, value) => total + value, 0) / values.length).toFixed(1))
}
