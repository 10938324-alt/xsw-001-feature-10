<script setup>
import StarRating from './StarRating.vue'

const props = defineProps({
  villagers: {
    type: Array,
    required: true
  },
  period: {
    type: String,
    default: 'all'
  }
})

const emit = defineEmits(['update:period'])

const periodOptions = [
  { value: 'week', label: '本周' },
  { value: 'month', label: '本月' },
  { value: 'all', label: '累计' }
]
</script>

<template>
  <section class="leaderboard">
    <div class="leaderboard-header">
      <h2>热心村民榜</h2>
      <div class="period-toggle" role="group" aria-label="时间维度切换">
        <button
          v-for="opt in periodOptions"
          :key="opt.value"
          type="button"
          :class="{ active: period === opt.value }"
          @click="emit('update:period', opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>
    <ol>
      <li v-for="(villager, index) in villagers" :key="villager.id">
        <span class="rank">{{ index + 1 }}</span>
        <div>
          <strong>{{ villager.name }}</strong>
          <small>{{ villager.village }} · 成功交换 {{ villager.successCount }} 次</small>
          <StarRating :value="villager.averageRating" readonly />
        </div>
        <em>{{ Math.round(villager.goodRate * 100) }}%</em>
      </li>
    </ol>
  </section>
</template>
