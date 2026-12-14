<script setup>
  import { ref, computed, onMounted } from 'vue'
  import { useCharStore } from '@/store/char'
  import { useSettingStore } from '@/store/setting'
  import { getAssetsFile } from '@/utils/assets/getAssetsFile'
  import teamTacticsOptions from '@/assets/team-tactics-data/teamTacticsOptions.json'

  const props = defineProps({
    selectedTab: {
      type: Number,
      required: true,
    },
  })

  const emit = defineEmits(['close'])

  const charStore = useCharStore()
  const settingStore = useSettingStore()

  const isVisible = ref(false)
  onMounted(() => {
    isVisible.value = true
  })

  const currentLang = computed(() => settingStore.lang || 'zh-TW')
  const selectedTactics = computed(() => charStore.getTeamTactics(props.selectedTab))

  const modalLabels = {
    transcendence: {
      'zh-TW': '超越量表',
      'jp': '超越ゲージ',
      'zh-CN': '超越量表',
      'zh-CN-CN': '超越量表',
    },
    synchro: {
      'zh-TW': '部隊同步',
      'jp': '部隊シンクロ',
      'zh-CN': '部队同步',
      'zh-CN-CN': '部队同步',
    },
    unimplemented: {
      'zh-TW': '未實裝',
      'jp': '未実装',
      'zh-CN': '未实装',
      'zh-CN-CN': '未实装',
    },
  }

  const closeModal = () => {
    isVisible.value = false
    setTimeout(() => {
      emit('close')
    }, 220)
  }

  const handleSelect = (value) => {
    const nextValue = selectedTactics.value === value ? null : value
    charStore.setTeamTactics(props.selectedTab, nextValue)
    closeModal()
  }

  const handleClear = () => {
    charStore.setTeamTactics(props.selectedTab, null)
    closeModal()
  }
</script>

<template>
  <teleport to="body">
    <transition name="modal-fade">
      <div v-if="isVisible" class="tactics-overlay" @click="closeModal">
        <div class="tactics-modal" @click.stop>
          <div class="modal-header">
            <h3 class="modal-title">Tactics</h3>
            <button class="close-button" @click="closeModal">
              <img src="@/assets/custom-icon/close.svg" alt="Close" />
            </button>
          </div>

          <div class="modal-body">
            <!-- 超越量表 -->
            <div class="section">
              <div class="section-title transcendence-title">{{ modalLabels.transcendence[currentLang] }}</div>
              <div class="option-grid transcendence-grid">
                <button
                  v-for="item in teamTacticsOptions.transcendence"
                  :key="item.value"
                  type="button"
                  :class="['option-card', { active: selectedTactics === item.value }]"
                  @click="handleSelect(item.value)">
                  <img :src="getAssetsFile(item.icon)" :alt="item.names[currentLang]" class="option-icon element-icon" />
                  <span class="option-name">{{ item.names[currentLang] }}</span>
                </button>
              </div>
            </div>

            <!-- 部隊同步 -->
            <div class="section">
              <div class="section-title synchro-title">{{ modalLabels.synchro[currentLang] }}</div>
              <div class="option-grid synchro-grid">
                <button
                  v-for="item in teamTacticsOptions.synchro"
                  :key="item.value"
                  type="button"
                  :class="[
                    'option-card',
                    'synchro-card',
                    {
                      active: selectedTactics === item.value,
                      unimplemented: !item.implemented,
                    },
                  ]"
                  @click="handleSelect(item.value)">
                  <img :src="getAssetsFile(item.icon)" :alt="item.names[currentLang]" class="option-icon squad-icon" />
                  <span class="option-name">{{ item.squad }}</span>
                  <span v-if="!item.implemented" class="unimplemented-tag">
                    {{ modalLabels.unimplemented[currentLang] }}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button v-if="selectedTactics" type="button" class="clear-button" @click="handleClear">Reset</button>
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<style scoped>
  .modal-fade-enter-active,
  .modal-fade-leave-active {
    transition: opacity 0.22s ease;
  }
  .modal-fade-enter-from,
  .modal-fade-leave-to {
    opacity: 0;
  }

  .tactics-overlay {
    position: fixed;
    inset: 0;
    background-color: rgba(0, 0, 0, 0.55);
    backdrop-filter: blur(5px);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1100;
    padding: 16px;
  }

  .tactics-modal {
    width: min(560px, 100%);
    max-height: 90vh;
    overflow-y: auto;
    background-color: var(--bg-color-dark);
    border: 2px solid var(--border-color-dark-cyan);
    border-radius: 18px;
    padding: 18px 22px 20px;
    color: #f3eff6;
    box-shadow: 0 12px 36px rgba(0, 0, 0, 0.65);
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }

  .modal-title {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 0.5px;
  }

  .close-button {
    background: transparent;
    border: none;
    width: 30px;
    height: 30px;
    padding: 4px;
    cursor: pointer;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .close-button:hover {
    background-color: rgba(255, 255, 255, 0.12);
  }
  .close-button img {
    width: 100%;
    height: 100%;
  }

  .section + .section {
    margin-top: 18px;
  }

  .section-title {
    font-size: 15px;
    font-weight: 700;
    margin-bottom: 10px;
    padding-left: 8px;
    border-left: 3px solid #9d49ce;
    width: fit-content;
  }

  .transcendence-title {
    border-left-color: #ff5c5c;
    background-image: linear-gradient(135deg, #ff5c5c 0%, #ffd84d 28%, #4da6ff 55%, #787d8a 78%, #ffffff 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    font-weight: 900;
  }

  .synchro-title {
    border-left-color: #36d6b4;
    background-image: linear-gradient(180deg, #eafff6 0%, #6ef2c8 50%, #1cb898 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }

  .option-grid {
    display: grid;
    gap: 10px;
  }

  .transcendence-grid {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }

  .synchro-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .option-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 10px 6px;
    border-radius: 12px;
    border: 1.5px solid rgba(255, 255, 255, 0.14);
    background-color: rgba(255, 255, 255, 0.05);
    color: #f3eff6;
    cursor: pointer;
    transition:
      transform 0.15s ease,
      border-color 0.15s ease,
      background-color 0.15s ease,
      box-shadow 0.15s ease;
  }

  .option-card:hover {
    transform: translateY(-2px);
    background-color: rgba(255, 255, 255, 0.11);
    border-color: rgba(210, 160, 255, 0.65);
  }

  .option-card.active {
    border-color: #c87dff;
    background-color: rgba(157, 73, 206, 0.28);
    box-shadow: 0 0 12px rgba(180, 90, 255, 0.55);
  }

  .synchro-card.active {
    border-color: #5ce8c4;
    background-color: rgba(28, 184, 152, 0.24);
    box-shadow: 0 0 12px rgba(92, 232, 196, 0.5);
  }

  .option-card.unimplemented {
    opacity: 0.68;
  }

  .option-card.unimplemented:hover,
  .option-card.unimplemented.active {
    opacity: 1;
  }

  .option-icon {
    object-fit: contain;
  }

  .element-icon {
    width: 36px;
    height: 36px;
  }

  .squad-icon {
    width: 40px;
    height: 40px;
  }

  .option-name {
    font-size: 13px;
    font-weight: 600;
    text-align: center;
    line-height: 1.2;
  }

  .unimplemented-tag {
    font-size: 11px;
    padding: 1px 6px;
    border-radius: 999px;
    background-color: rgba(255, 196, 86, 0.18);
    border: 1px solid rgba(255, 196, 86, 0.45);
    color: #ffd37a;
    line-height: 1.3;
  }

  .modal-footer {
    margin-top: 16px;
    display: flex;
    justify-content: flex-end;
    min-height: 32px;
  }

  .clear-button {
    background-color: rgba(255, 90, 90, 0.16);
    border: 1px solid rgba(255, 110, 110, 0.5);
    color: #ffb3b3;
    padding: 6px 14px;
    border-radius: 8px;
    font-size: 13px;
    cursor: pointer;
    transition: background-color 0.15s ease;
  }

  .clear-button:hover {
    background-color: rgba(255, 90, 90, 0.3);
  }

  @media (max-width: 560px) {
    .transcendence-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .synchro-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
