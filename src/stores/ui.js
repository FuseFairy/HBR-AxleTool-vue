import { defineStore } from 'pinia'
import { ref } from 'vue'
import { SHOW_TAGS } from '@/data/constants'

export const useUiStore = defineStore(
  'hbr-v2-ui',
  () => {
    const activeTeamTab = ref(1)
    const pickerTeamTab = ref(1)
    const isSidebarOpen = ref(typeof window !== 'undefined' ? window.innerWidth >= 1024 : true)
    const showTags = ref(SHOW_TAGS.map((t) => t.id))
    const showTeams = ref([])

    function toggleSidebar() {
      isSidebarOpen.value = !isSidebarOpen.value
    }

    function toggleShowTag(tagId) {
      const idx = showTags.value.indexOf(tagId)
      if (idx >= 0) {
        showTags.value.splice(idx, 1)
      } else {
        showTags.value.push(tagId)
      }
    }

    function toggleShowTeam(teamId) {
      const idx = showTeams.value.indexOf(teamId)
      if (idx >= 0) {
        showTeams.value.splice(idx, 1)
      } else {
        showTeams.value.push(teamId)
        showTeams.value.sort((a, b) => a - b)
      }
    }

    return {
      activeTeamTab,
      pickerTeamTab,
      isSidebarOpen,
      showTags,
      showTeams,
      toggleSidebar,
      toggleShowTag,
      toggleShowTeam,
    }
  },
  {
    persist: {
      storage: localStorage,
      pick: ['activeTeamTab', 'pickerTeamTab', 'showTags'],
    },
  },
)
