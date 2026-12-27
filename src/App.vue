<script setup lang="ts">
import AliasView from '@/components/AliasView.vue'
import ComboView from '@/components/combo/ComboView.vue'
import FrameTableView from '@/components/frames/FrameTableView.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import BottomNav from '@/components/layout/BottomNav.vue'
import MatchupNotesView from '@/components/MatchupNotesView.vue'
import PunishQuizView from '@/components/PunishQuizView.vue'
import SetupView from '@/components/setup/SetupView.vue'
import { useCharacterStore } from '@/stores/characterStore'

const characterStore = useCharacterStore()
</script>

<template>
  <div class="min-h-svh">
    <AppHeader />
    <BottomNav />
    <main class="safe-bottom mx-auto max-w-6xl px-4 py-4 md:pb-10">
      <ComboView v-if="characterStore.view === 'combos'" />
      <FrameTableView v-else-if="characterStore.view === 'frames'" />
      <SetupView v-else-if="characterStore.view === 'setups'" kind="setup" />
      <SetupView v-else-if="characterStore.view === 'oki'" kind="oki" />
      <PunishQuizView v-else-if="characterStore.view === 'quiz'" />
      <MatchupNotesView v-else-if="characterStore.view === 'notes'" />
      <AliasView v-else />
    </main>
  </div>
</template>
