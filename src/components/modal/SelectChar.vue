<script setup>
  import { ref, watch, computed, onMounted } from 'vue'
  import Multiselect from '@vueform/multiselect'
  import { useCharStore, createEmptySupport } from '@/store/char'
  import { useSkillStore } from '@/store/axle'
  import { useSettingStore } from '@/store/setting'
  import { useUiStore } from '@/store/ui'
  import { getTargetOptions } from '@/utils/state-getters/getTargetOptions'
  import { fetchCharacterOptions } from '@/utils/data-fetching/fetchCharacterOptions'
  import { fetchStyleOptions } from '@/utils/data-fetching/fetchStyleOptions'
  import { fetchSkillOptions } from '@/utils/data-fetching/fetchSkillOptions'
  import { fetchPassiveSkillOptions } from '@/utils/data-fetching/fetchPassiveSkillOptions'
  import { getAssetsFile } from '@/utils/assets/getAssetsFile'
  import { fetchCommandSkill } from '@/utils/data-fetching/fetchCommandSkill'
  import { find } from 'lodash-es'
  import { OverlayScrollbarsComponent } from 'overlayscrollbars-vue'
  import { scrollbarOptions } from '@/config/scrollbarConfig.js'
  import VueSlider from 'vue-slider-component'
  import '@/style/slider/slider.css'

  const charStore = useCharStore()
  const uiStore = useUiStore()
  const settingStore = useSettingStore()
  const skillStore = useSkillStore()

  const props = defineProps({
    buttonKey: {
      type: Number,
      required: true,
    },
    selectedTab: {
      type: Number,
      required: true,
    },
  })

  const teamOptions = [
    { value: '30G', name: '30G', icon: 'team-icon/30G.webp' },
    { value: '31A', name: '31A', icon: 'team-icon/31A.webp' },
    { value: '31B', name: '31B', icon: 'team-icon/31B.webp' },
    { value: '31C', name: '31C', icon: 'team-icon/31C.webp' },
    { value: '31D', name: '31D', icon: 'team-icon/31D.webp' },
    { value: '31E', name: '31E', icon: 'team-icon/31E.webp' },
    { value: '31F', name: '31F', icon: 'team-icon/31F.webp' },
    { value: '31X', name: '31X', icon: 'team-icon/31X.webp' },
    { value: '19A', name: '19A', icon: 'team-icon/19A.webp' },
    { value: '31AB', name: 'Angel Beats!', icon: 'team-icon/Angel Beats.webp' },
    { value: 'P5R', name: 'Persona 5 Royal', icon: 'team-icon/p5r.webp' },
    { value: 'Command', name: '司令部', icon: 'team-icon/Command.webp' },
  ]
  const earringOptions = [
    {
      value: 'BREAK耳環',
      names: { 'zh-TW': 'BREAK耳環', 'jp': 'ブレイクピアス', 'zh-CN': 'BREAK耳环', 'zh-CN-CN': '击碎耳坠' },
      icon: 'earring-icon/break.webp',
    },
    {
      value: '進攻耳環',
      names: { 'zh-TW': '進攻耳環', 'jp': 'アタックピアス', 'zh-CN': '进攻耳环', 'zh-CN-CN': '攻击耳坠' },
      icon: 'earring-icon/attach.webp',
    },
    {
      value: 'DRIVE耳環',
      names: { 'zh-TW': 'DRIVE耳環', 'jp': 'ドライブピアス', 'zh-CN': 'DRIVE耳环', 'zh-CN-CN': '驱动耳坠' },
      icon: 'earring-icon/drive.webp',
    },
    {
      value: '爆破耳環',
      names: { 'zh-TW': '爆破耳環', 'jp': 'ブラストピアス', 'zh-CN': '爆破耳环', 'zh-CN-CN': '破坏耳坠' },
      icon: 'earring-icon/explosion.webp',
    },
  ]
  const spiritualOptions = [
    { value: '1', name: '+1' },
    { value: '2', name: '+2' },
    { value: '3', name: '+3' },
    { value: '4', name: '+4' },
    { value: '5', name: '+5' },
  ]
  // The slider needs a number; 0 on the slider = null (not set) in the store
  const reincarnationValue = computed({
    get: () => charStore.selections[props.selectedTab][props.buttonKey].reincarnation ?? 0,
    set: (v) => charStore.setSelection(props.buttonKey, 'reincarnation', v === 0 ? null : v, props.selectedTab),
  })
  const clearReincarnation = () => {
    charStore.setSelection(props.buttonKey, 'reincarnation', null, props.selectedTab)
  }
  const rankOptions = Array.from({ length: 10 }, (_, i) => i + 1)
  const characterOptions = ref([])
  const styleOptions = ref([])
  const passiveSkillOptions = ref([])
  const isVisible = ref(false)

  const selectedTeam = ref(charStore.getSelection(props.buttonKey, 'team', props.selectedTab))
  const selectedCharacter = ref(charStore.getSelection(props.buttonKey, 'character', props.selectedTab))
  const selectedStyle = ref(charStore.getSelection(props.buttonKey, 'style', props.selectedTab))
  const selectedEarring = ref(charStore.getSelection(props.buttonKey, 'earring', props.selectedTab))
  const selectedRank = ref(charStore.getSelection(props.buttonKey, 'rank', props.selectedTab))
  const selectedFlower = ref(charStore.getSelection(props.buttonKey, 'flower', props.selectedTab))
  const selectedPassiveSkill = ref(charStore.getSelection(props.buttonKey, 'passiveSkill', props.selectedTab))

  const isCharDisabled = computed(() => !selectedTeam.value)
  const isStyleDisabled = computed(() => !selectedCharacter.value)
  const isOtherDisable = computed(() => !selectedStyle.value)

  // Resonance (共鳴) supporting character: Team → Character → Style → Rank
  const getSupport = () => {
    const slot = charStore.selections[props.selectedTab][props.buttonKey]
    if (!slot.support) slot.support = createEmptySupport() // teams saved before this feature
    return slot.support
  }
  const setSupport = (field, value) => {
    getSupport()[field] = value ?? null
  }
  const savedSupport = charStore.selections[props.selectedTab][props.buttonKey]?.support ?? createEmptySupport()
  const supportTeam = ref(savedSupport.team)
  const supportCharacter = ref(savedSupport.character)
  const supportStyle = ref(savedSupport.style)
  const supportRank = ref(savedSupport.rank)
  // The pickers only show when "Resonance" is ticked; ticked by default if a supporter is saved
  const showSupport = ref(!!savedSupport.team)
  const supportCrucial = ref(!!savedSupport.crucial)
  const supportCharacterOptions = ref([])
  const supportStyleOptions = ref([])

  const isSupportCharDisabled = computed(() => isOtherDisable.value || !supportTeam.value)
  const isSupportStyleDisabled = computed(() => isSupportCharDisabled.value || !supportCharacter.value)
  const isSupportRankDisabled = computed(() => isSupportStyleDisabled.value || !supportStyle.value)

  const initializeOptions = async () => {
    if (selectedTeam.value) {
      characterOptions.value = await fetchCharacterOptions(selectedTeam.value)
    }
    if (selectedCharacter.value) {
      styleOptions.value = await fetchStyleOptions(selectedCharacter.value, selectedTeam.value)
    }
    if (selectedStyle.value) {
      passiveSkillOptions.value = await fetchPassiveSkillOptions(
        selectedCharacter.value,
        selectedTeam.value,
        selectedStyle.value,
      )
      charStore.setSelection(props.buttonKey, 'passiveSkill_value', passiveSkillOptions.value, props.selectedTab)
    }
    if (supportTeam.value) {
      supportCharacterOptions.value = await fetchCharacterOptions(supportTeam.value)
    }
    if (supportCharacter.value) {
      supportStyleOptions.value = await fetchStyleOptions(supportCharacter.value, supportTeam.value)
    }
  }

  onMounted(async () => {
    isVisible.value = true
    await initializeOptions()
  })

  watch(selectedTeam, async (newTeam) => {
    charStore.setSelection(props.buttonKey, 'team', newTeam, props.selectedTab)
    if (newTeam) {
      characterOptions.value = await fetchCharacterOptions(newTeam)
      selectedCharacter.value = null
      selectedStyle.value = null
    } else {
      characterOptions.value = []
      selectedCharacter.value = null
      selectedStyle.value = null
    }
  })

  watch(selectedCharacter, async (newChar) => {
    charStore.setSelection(props.buttonKey, 'character', newChar, props.selectedTab)
    if (newChar) {
      styleOptions.value = await fetchStyleOptions(newChar, selectedTeam.value)
      selectedStyle.value = null
    } else {
      styleOptions.value = []
      selectedStyle.value = null
    }
  })

  watch(
    selectedStyle,
    async (newStyle, oldStyle) => {
      if (newStyle) {
        const selectedOption = styleOptions.value.find((option) => option.value === newStyle)
        if (selectedOption) {
          passiveSkillOptions.value = await fetchPassiveSkillOptions(
            selectedCharacter.value,
            selectedTeam.value,
            newStyle,
          )
          const commandSkill = await fetchCommandSkill(selectedCharacter.value, selectedTeam.value, newStyle)
          charStore.setSelection(props.buttonKey, 'commandSkill', commandSkill, props.selectedTab)
          charStore.setSelection(props.buttonKey, 'style', newStyle, props.selectedTab)
          charStore.setSelection(props.buttonKey, 'img', selectedOption.icon, props.selectedTab)
          charStore.setSelection(props.buttonKey, 'style_id', selectedOption.id, props.selectedTab)
          charStore.setSelection(props.buttonKey, 'passiveSkill', [], props.selectedTab)
          charStore.setSelection(props.buttonKey, 'passiveSkill_value', passiveSkillOptions.value, props.selectedTab)

          const findCharInfo = find(characterOptions.value, { value: selectedCharacter.value })
          charStore.setSelection(props.buttonKey, 'character_info', findCharInfo, props.selectedTab)

          selectedPassiveSkill.value = []
        }
      } else {
        charStore.setSelection(props.buttonKey, 'style', null, props.selectedTab)
        charStore.setSelection(props.buttonKey, 'img', null, props.selectedTab)
        charStore.setSelection(props.buttonKey, 'rank', null, props.selectedTab)
        charStore.setSelection(props.buttonKey, 'flower', null, props.selectedTab)
        charStore.setSelection(props.buttonKey, 'earring', null, props.selectedTab)
        charStore.setSelection(props.buttonKey, 'commandSkill', null, props.selectedTab)
        charStore.setSelection(props.buttonKey, 'passiveSkill', [], props.selectedTab)
        charStore.setSelection(props.buttonKey, 'passiveSkill_value', [], props.selectedTab)
        charStore.setSelection(props.buttonKey, 'skill', [], props.selectedTab)
        charStore.setSelection(props.buttonKey, 'character_info', {}, props.selectedTab)
        charStore.setSelection(props.buttonKey, 'spiritual', null, props.selectedTab)
        charStore.setSelection(props.buttonKey, 'reincarnation', null, props.selectedTab)
        charStore.setSelection(props.buttonKey, 'support', createEmptySupport(), props.selectedTab)

        selectedRank.value = null
        selectedPassiveSkill.value = []
        selectedFlower.value = false
        selectedEarring.value = null
      }

      // 檢查是否需要重置各回合的內容
      if (uiStore.sliderRows > 0 && oldStyle) {
        console.log('skillStore.skills before reset:', skillStore.skills)

        skillStore.skills.forEach((row, rowIndex) => {
          row.forEach((button, buttonIndex) => {
            if (button.selectedTab !== props.selectedTab) return
            const targetList = getTargetOptions(rowIndex, buttonIndex)
            const targetValues = targetList.map((item) => item.value)
            const shouldResetAll = button.style === oldStyle
            const shouldResetTarget = !targetValues.includes(button.target)

            if (shouldResetAll || shouldResetTarget) {
              skillStore.skills[rowIndex][buttonIndex] = shouldResetAll
                ? {
                    selectedTab: null,
                    style: null,
                    style_img: null,
                    skill: null,
                    target: null,
                    cancerTarget: null,
                    is1Damage: false,
                  }
                : { ...button, target: null }
            }
          })
        })

        console.log('skillStore.skills after reset:', skillStore.skills)
      }
    },
    { immediate: false },
  )

  watch(supportTeam, async (newTeam) => {
    setSupport('team', newTeam)
    supportCharacter.value = null
    supportStyle.value = null
    supportCharacterOptions.value = newTeam ? await fetchCharacterOptions(newTeam) : []
  })

  watch(supportCharacter, async (newChar) => {
    setSupport('character', newChar)
    supportStyle.value = null
    supportStyleOptions.value = newChar ? await fetchStyleOptions(newChar, supportTeam.value) : []
  })

  watch(supportStyle, (newStyle) => {
    const option = supportStyleOptions.value.find((o) => o.value === newStyle)
    setSupport('style', option ? newStyle : null)
    setSupport('style_id', option?.id)
    setSupport('img', option?.icon)
    if (!option) supportRank.value = null
  })

  watch(supportRank, (newRank) => setSupport('rank', newRank))
  watch(supportCrucial, (crucial) => setSupport('crucial', crucial))

  // Unticking "Resonance" removes the supporter
  watch(showSupport, (on) => {
    if (!on) {
      supportTeam.value = null
      supportCrucial.value = false
    }
  })

  // The main style was cleared: clear the supporter too
  watch(isOtherDisable, (disabled) => {
    if (disabled) showSupport.value = false
  })

  const toggleCheckbox = () => {
    if (!isOtherDisable.value) {
      selectedFlower.value = !selectedFlower.value
      charStore.setSelection(props.buttonKey, 'flower', selectedFlower, props.selectedTab)
    }
  }

  const emit = defineEmits(['close'])
  const closeContainer = async () => {
    isVisible.value = false
    setTimeout(async () => {
      if (selectedStyle.value) {
        const skills = await fetchSkillOptions(selectedCharacter.value, selectedTeam.value, selectedStyle.value)
        charStore.setSelection(props.buttonKey, 'skill', skills, props.selectedTab)
      }
      emit('close')
    }, 300)
  }
</script>

<template>
  <teleport to="body">
    <transition name="modal-fade">
      <div v-if="isVisible" class="overlay" @click="closeContainer">
        <div class="container" @click.stop>
          <div class="button-group">
            <button class="close" @click="closeContainer">
              <img src="@/assets/custom-icon/close.svg" alt="Close" />
            </button>
          </div>
          <OverlayScrollbarsComponent class="content overlayscrollbars-vue" :options="scrollbarOptions" defer>
            <div class="section" style="padding: 0">
              <label>Team</label>
              <Multiselect v-model="selectedTeam" placeholder="Select team" label="name" :options="teamOptions">
                <template #singlelabel="{ value }">
                  <div class="multiselect-single-label">
                    <img class="label-icon" :src="getAssetsFile(value.icon)" />
                    <span :title="value.name">{{ value.name }}</span>
                  </div>
                </template>
                <template #option="{ option }">
                  <img class="option-icon" :src="getAssetsFile(option.icon)" />
                  <span :title="option.name">{{ option.name }}</span>
                </template>
              </Multiselect>
            </div>
            <div class="section">
              <label>Character</label>
              <Multiselect
                v-model="selectedCharacter"
                placeholder="Select character"
                :disabled="isCharDisabled"
                :options="characterOptions"
                label="names"
                track-by="value">
                <template #singlelabel="{ value }">
                  <div class="multiselect-single-label">
                    <img class="label-icon" :src="getAssetsFile(value.icon)" />
                    <span :title="value.names[settingStore.lang]">{{ value.names[settingStore.lang] }}</span>
                  </div>
                </template>
                <template #option="{ option }">
                  <img class="option-icon" :src="getAssetsFile(option.icon)" />
                  <span :title="option.names[settingStore.lang]">{{ option.names[settingStore.lang] }}</span>
                </template>
              </Multiselect>
            </div>
            <div class="section">
              <label>Style</label>
              <Multiselect
                v-model="selectedStyle"
                placeholder="Select style"
                :disabled="isStyleDisabled"
                :options="styleOptions"
                label="names"
                track-by="value">
                <template #singlelabel="{ value }">
                  <div class="multiselect-single-label">
                    <img class="label-icon" :src="getAssetsFile(value.icon)" />
                    <span :title="value.names[settingStore.lang]">{{ value.names[settingStore.lang] }}</span>
                  </div>
                </template>
                <template #option="{ option }">
                  <img class="option-icon" :src="getAssetsFile(option.icon)" />
                  <span :title="option.names[settingStore.lang]">{{ option.names[settingStore.lang] }}</span>
                </template>
              </Multiselect>
            </div>
            <div class="section">
              <label>Rank</label>
              <Multiselect
                v-model="selectedRank"
                placeholder="Select Rank"
                :disabled="isOtherDisable"
                :options="rankOptions"
                @change="(value) => charStore.setSelection(props.buttonKey, 'rank', value, props.selectedTab)" />
              <div class="flower-container">
                <input
                  v-model="selectedFlower"
                  type="checkbox"
                  :disabled="isOtherDisable"
                  @change="charStore.setSelection(props.buttonKey, 'flower', selectedFlower, props.selectedTab)" />
                <img
                  src="/src/assets/common/flower.webp"
                  alt="Is Flower"
                  :class="['flower-icon', { 'flower-icon-disabled': isOtherDisable }]"
                  draggable="false"
                  @click="toggleCheckbox" />
              </div>
            </div>
            <div class="section">
              <label>Earring</label>
              <Multiselect
                v-model="charStore.selections[props.selectedTab][props.buttonKey]['earring']"
                placeholder="Select earring"
                :disabled="isOtherDisable"
                :options="earringOptions"
                label="names"
                track-by="value">
                <template #singlelabel="{ value }">
                  <div class="multiselect-single-label">
                    <img class="label-icon" :src="getAssetsFile(value.icon)" />
                    <span :title="value.names[settingStore.lang]">{{ value.names[settingStore.lang] }}</span>
                  </div>
                </template>
                <template #option="{ option }">
                  <img class="option-icon" :src="getAssetsFile(option.icon)" />
                  <span :title="option.names[settingStore.lang]">{{ option.names[settingStore.lang] }}</span>
                </template>
              </Multiselect>
            </div>
            <div class="section">
              <label>Passive Skill</label>
              <Multiselect
                v-model="charStore.selections[props.selectedTab][props.buttonKey]['passiveSkill']"
                mode="tags"
                placeholder="Select passive skill"
                :close-on-select="false"
                :disabled="isOtherDisable"
                :options="passiveSkillOptions"
                label="names"
                track-by="value"
                :locale="settingStore.lang"
                fallback-locale="zh-TW" />
            </div>
            <div class="section">
              <label>Spiritual Rupture</label>
              <Multiselect
                v-model="charStore.selections[props.selectedTab][props.buttonKey]['spiritual']"
                placeholder="Select Spiritual level"
                :disabled="isOtherDisable"
                :options="spiritualOptions"
                label="name"
                track-by="value" />
            </div>
            <div class="section">
              <div class="slider-label">
                <label>Reincarnation Count：{{ reincarnationValue || '-' }}</label>
                <button
                  type="button"
                  class="slider-clear"
                  title="Clear"
                  :disabled="isOtherDisable || reincarnationValue === 0"
                  @click="clearReincarnation">
                  ✕
                </button>
              </div>
              <div class="slider-wrap">
                <vue-slider
                  v-model="reincarnationValue"
                  :disabled="isOtherDisable"
                  :min="0"
                  :max="20"
                  :interval="1"
                  :contained="true"
                  :drag-on-click="true"
                  :marks="{ 0: 'None', 20: '20' }" />
              </div>
            </div>
            <!-- Resonance (共鳴) supporting character -->
            <div class="resonance-title">
              <label class="resonance-toggle" :class="{ disabled: isOtherDisable }">
                <input v-model="showSupport" type="checkbox" :disabled="isOtherDisable" />
                Resonance
              </label>
              <label v-if="showSupport" class="resonance-toggle crucial-toggle">
                <input v-model="supportCrucial" type="checkbox" />
                Crucial
              </label>
            </div>
            <template v-if="showSupport">
              <div class="section">
                <label>Team</label>
                <Multiselect
                  v-model="supportTeam"
                  placeholder="Select team"
                  label="name"
                  :disabled="isOtherDisable"
                  :options="teamOptions">
                  <template #singlelabel="{ value }">
                    <div class="multiselect-single-label">
                      <img class="label-icon" :src="getAssetsFile(value.icon)" />
                      <span :title="value.name">{{ value.name }}</span>
                    </div>
                  </template>
                  <template #option="{ option }">
                    <img class="option-icon" :src="getAssetsFile(option.icon)" />
                    <span :title="option.name">{{ option.name }}</span>
                  </template>
                </Multiselect>
              </div>
              <div class="section">
                <label>Character</label>
                <Multiselect
                  v-model="supportCharacter"
                  placeholder="Select character"
                  :disabled="isSupportCharDisabled"
                  :options="supportCharacterOptions"
                  label="names"
                  track-by="value">
                  <template #singlelabel="{ value }">
                    <div class="multiselect-single-label">
                      <img class="label-icon" :src="getAssetsFile(value.icon)" />
                      <span :title="value.names[settingStore.lang]">{{ value.names[settingStore.lang] }}</span>
                    </div>
                  </template>
                  <template #option="{ option }">
                    <img class="option-icon" :src="getAssetsFile(option.icon)" />
                    <span :title="option.names[settingStore.lang]">{{ option.names[settingStore.lang] }}</span>
                  </template>
                </Multiselect>
              </div>
              <div class="section">
                <label>Style</label>
                <Multiselect
                  v-model="supportStyle"
                  placeholder="Select style"
                  :disabled="isSupportStyleDisabled"
                  :options="supportStyleOptions"
                  label="names"
                  track-by="value">
                  <template #singlelabel="{ value }">
                    <div class="multiselect-single-label">
                      <img class="label-icon" :src="getAssetsFile(value.icon)" />
                      <span :title="value.names[settingStore.lang]">{{ value.names[settingStore.lang] }}</span>
                    </div>
                  </template>
                  <template #option="{ option }">
                    <img class="option-icon" :src="getAssetsFile(option.icon)" />
                    <span :title="option.names[settingStore.lang]">{{ option.names[settingStore.lang] }}</span>
                  </template>
                </Multiselect>
              </div>
              <div class="section resonance-last">
                <label>Rank</label>
                <Multiselect
                  v-model="supportRank"
                  placeholder="Select Rank"
                  :disabled="isSupportRankDisabled"
                  :options="rankOptions" />
              </div>
            </template>
          </OverlayScrollbarsComponent>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<style src="@vueform/multiselect/themes/default.css" />
<style scoped>
  .content {
    position: relative;
    height: 100%;
    width: 100%;
    padding: 0 1.25rem;
    overflow: hidden;
  }

  .modal-fade-enter-active,
  .modal-fade-leave-active {
    transition: opacity 0.3s ease;
  }

  .modal-fade-enter-from,
  .modal-fade-leave-to {
    opacity: 0;
  }
  @keyframes modal-scale-in {
    from {
      transform: translate(-50%, -50%) scale(0.8);
      opacity: 0;
    }
    to {
      transform: translate(-50%, -50%) scale(1);
      opacity: 1;
    }
  }
  @keyframes modal-scale-out {
    from {
      transform: translate(-50%, -50%) scale(1);
      opacity: 1;
    }
    to {
      transform: translate(-50%, -50%) scale(0.8);
      opacity: 0;
    }
  }
  .modal-fade-enter-active .container {
    animation: modal-scale-in 0.3s ease;
  }
  .modal-fade-leave-active .container {
    animation: modal-scale-out 0.3s ease forwards;
  }
  .close {
    background-color: transparent;
    padding: 1px;
    border: none;
    box-sizing: border-box;
    height: 32px;
    width: 32px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .close img {
    height: 100%;
    width: 100%;
  }
  .close:hover {
    cursor: pointer;
  }
  .flower-container {
    display: flex;
    align-items: center;
    margin-top: 2px;
  }
  .flower-container > input,
  .flower-container > img {
    cursor: pointer;
  }
  .flower-container > input:disabled {
    cursor: not-allowed;
    opacity: 0.8;
  }
  .flower-icon {
    margin-left: 10px;
    width: 50px;
    height: 50px;
    pointer-events: auto;
  }
  .flower-icon-disabled {
    cursor: not-allowed !important;
    opacity: 0.8;
  }
  span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    display: inline-block;
  }
  .section {
    padding-top: var(--spacing-6);
  }
  .section .multiselect.is-disabled,
  .section .multiselect.is-disabled * {
    opacity: 0.8;
    cursor: not-allowed !important;
  }
  .overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100vh;
    background-color: rgba(0, 0, 0, 0.5);
    justify-content: center;
    align-items: center;
    z-index: 1100;
    backdrop-filter: blur(5px);
  }
  .container {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background-color: var(--bg-color-dark);
    height: auto;
    max-height: 95%;
    width: 50%;
    border-radius: 20px;
    display: flex;
    flex-direction: column;
    padding-bottom: var(--spacing-4);
    border: 3px solid #262426;
  }
  .container > .close {
    position: absolute;
    top: 1rem;
    right: 1rem;
  }
  .container > .close > img {
    width: 24px;
    height: 24px;
  }
  .container > .close > img:hover {
    opacity: 0.8;
  }
  .container > .close > img:active {
    opacity: 0.6;
  }
  .container > .title {
    display: flex;
  }
  .button-group {
    display: flex;
    justify-content: flex-end;
    padding: var(--spacing-4);
  }

  label {
    font-family: var(--font-family-serif);
    color: white;
  }
  .resonance-title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: var(--spacing-4);
    padding-top: var(--spacing-4);
    border-top: 2px solid rgba(162, 255, 249, 0.35);
    font-family: var(--font-family-serif);
    font-size: 20px;
    color: #a2fff9;
  }
  .resonance-toggle {
    display: flex;
    align-items: center;
    gap: 8px;
    color: inherit;
    cursor: pointer;
    user-select: none;
  }
  .crucial-toggle {
    color: #f28ac4; /* matches the purple-red Crucial aura in the table */
    font-size: 17px;
  }
  .resonance-toggle.crucial-toggle input {
    accent-color: #de4096;
  }
  .resonance-toggle input {
    width: 18px;
    height: 18px;
    margin: 0;
    accent-color: #a2fff9;
    cursor: inherit;
  }
  .resonance-toggle.disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .resonance-title:last-child {
    padding-bottom: var(--spacing-4);
  }
  .resonance-title + .section {
    padding-top: var(--spacing-3);
  }
  .resonance-last {
    padding-bottom: var(--spacing-4);
  }
  .option-icon,
  .label-icon {
    width: 32px;
    height: 32px;
  }
  :deep(.multiselect-single-label),
  :deep(.multiselect-option) {
    color: white;
  }
  :deep(.multiselect-option),
  .multiselect-single-label {
    display: flex;
    gap: 0.5rem;
  }
  .multiselect-single-label {
    width: 100%;
    justify-content: center;
    padding: 0;
  }
  :deep(.multiselect-tags-search) {
    background-color: black;
    color: white;
  }
  :deep(.multiselect) {
    background-color: black;
    border: 1px solid rgb(64, 68, 141);
    margin-top: 2px;
  }
  :deep(.multiselect.is-active) {
    box-shadow: none;
  }
  :deep(.multiselect-dropdown) {
    background-color: black;
    border: 1px solid rgb(64, 68, 141);
    max-height: 12rem;
  }
  :deep(.multiselect-dropdown::-webkit-scrollbar) {
    width: 5px;
  }
  :deep(.multiselect-dropdown::-webkit-scrollbar-track),
  :deep(.multiselect-dropdown::-webkit-scrollbar-thumb) {
    border-radius: 10px;
    box-shadow: inset 0 0 6px rgba(0, 0, 0, 0.3);
  }
  :deep(.multiselect-dropdown::-webkit-scrollbar-thumb) {
    background-color: #555;
  }
  :deep(.multiselect-option.is-selected) {
    background-color: rgb(60, 57, 57);
  }
  :deep(.multiselect-option.is-pointed) {
    background-color: rgb(160, 160, 167);
    color: rgb(0, 0, 0);
  }
  :deep(.multiselect-caret) {
    margin-left: 14px;
  }
  :deep(.multiselect-clear) {
    padding: 0;
  }
  :deep(.multiselect-clear-icon:hover),
  :deep(.multiselect-clear-icon:active),
  :deep(.multiselect-clear-icon:focus) {
    background-color: #999;
  }
  :deep(.multiselect-clear-icon) {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    display: inline-block;
    max-width: 100%;
    font-size: 0;
  }
  :deep(.multiselect-tag) {
    background-color: #663fba;
  }
  .slider-label {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .slider-clear {
    background: none;
    border: none;
    color: #999;
    font-size: 14px;
    padding: 0 4px;
    cursor: pointer;
  }
  .slider-clear:hover:not(:disabled) {
    color: #fff;
  }
  .slider-clear:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .slider-wrap {
    padding: 6px 8px 22px; /* room for the "None" / "20" labels */
  }
  @media (max-width: 900px) {
    .container {
      width: 90%;
    }
  }
</style>
