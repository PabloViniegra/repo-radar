<script setup lang="ts" generic="T extends string | number">
import { computed, nextTick, onBeforeUnmount, ref, useId, useTemplateRef, watch } from 'vue'
import { fadeOut, popoverIn, transitionHooks } from '@/animations'
import { computePopoverPosition, findTypeaheadIndex, resolveListboxKey } from '@/domain/listbox'
import OctIcon from './OctIcon.vue'

const props = defineProps<{ options: { value: T; label: string }[]; label?: string; disabled?: boolean }>()
const model = defineModel<T>({ required: true })

const uid = useId()
const triggerEl = useTemplateRef<HTMLButtonElement>('triggerEl')
const menuEl = useTemplateRef<HTMLElement>('menuEl')
const transition = transitionHooks(popoverIn, fadeOut)

const open = ref(false)
const activeIndex = ref(-1)
const menuStyle = ref<Record<string, string>>({})
let typeahead = ''
let typeaheadTimer: ReturnType<typeof setTimeout> | null = null

const selectedIndex = computed(() => props.options.findIndex((o) => o.value === model.value))
const selectedLabel = computed(() => props.options[selectedIndex.value]?.label ?? '')
const activeOptionId = computed(() => (open.value && activeIndex.value >= 0 ? `${uid}-opt-${activeIndex.value}` : undefined))

function clearTypeahead() {
  if (typeaheadTimer) clearTimeout(typeaheadTimer)
  typeaheadTimer = null
  typeahead = ''
}

function updatePosition() {
  const trigger = triggerEl.value
  const menu = menuEl.value

  if (!trigger || !menu) return
  const pos = computePopoverPosition(trigger.getBoundingClientRect(), menu.offsetWidth, menu.scrollHeight, window.innerWidth, window.innerHeight)
  menuStyle.value = { top: `${pos.top}px`, left: `${pos.left}px`, minWidth: `${pos.minWidth}px`, maxHeight: `${pos.maxHeight}px` }
}

function scrollActiveIntoView() {
  menuEl.value?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
}

async function openMenu(initial = selectedIndex.value) {
  if (props.disabled || !props.options.length) return
  activeIndex.value = initial >= 0 ? initial : 0
  open.value = true
  await nextTick()
  updatePosition()
  scrollActiveIntoView()
}

function closeMenu() {
  open.value = false
  clearTypeahead()
}

function selectIndex(index: number) {
  const option = props.options[index]

  if (props.disabled || !option) return
  model.value = option.value
  closeMenu()
  triggerEl.value?.focus()
}

function handleTypeahead(char: string) {
  const lower = char.toLowerCase()
  const repeated = typeahead.length === 1 && typeahead === lower
  typeahead = repeated ? lower : typeahead + lower

  if (typeaheadTimer) clearTimeout(typeaheadTimer)
  typeaheadTimer = setTimeout(clearTypeahead, 500)

  const current = open.value ? activeIndex.value : selectedIndex.value
  const match = findTypeaheadIndex(props.options.map((o) => o.label), typeahead, repeated ? current + 1 : Math.max(0, current))

  if (match === -1) return

  if (open.value) {
    activeIndex.value = match
    void nextTick(scrollActiveIntoView)
  } else {
    model.value = props.options[match].value
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.isComposing || props.disabled || !props.options.length) return
  const action = resolveListboxKey(e.key, open.value, activeIndex.value, selectedIndex.value, props.options.length, Boolean(typeahead))

  if (action.type === 'open') {
    e.preventDefault()
    void openMenu(action.index)
  } else if (action.type === 'move') {
    e.preventDefault()
    activeIndex.value = action.index
    void nextTick(scrollActiveIntoView)
  } else if (action.type === 'select') {
    e.preventDefault()
    selectIndex(action.index)
  } else if (action.type === 'close') {
    if (action.preventDefault) {
      e.preventDefault()
      e.stopPropagation()
    }

    closeMenu()
  } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault()
    handleTypeahead(e.key)
  }
}

function onOutside(e: Event) {
  const target = e.target

  if (!(target instanceof Node) || triggerEl.value?.contains(target) || menuEl.value?.contains(target)) return

  // Clicking the wrapping <label> triggers a click on the button itself; let toggle handle it.
  if (e.type === 'pointerdown' && triggerEl.value?.closest('label')?.contains(target)) return
  closeMenu()
}

function onViewportChange(e: Event) {
  if (e.type === 'scroll' && e.target instanceof Node && menuEl.value?.contains(e.target)) return
  updatePosition()
}

function bindListeners(active: boolean) {
  const method = active ? 'addEventListener' : 'removeEventListener'
  document[method]('pointerdown', onOutside, true)
  document[method]('focusin', onOutside, true)
  window[method]('resize', onViewportChange)
  window[method]('scroll', onViewportChange, true)
}

watch(open, bindListeners)

watch([() => props.disabled, () => props.options.length], ([disabled, count]) => {
  if (disabled || !count) closeMenu()
  else if (activeIndex.value >= count) activeIndex.value = count - 1
})

onBeforeUnmount(() => {
  clearTypeahead()
  bindListeners(false)
})
</script>

<template>
  <button
    ref="triggerEl" type="button" role="combobox" aria-haspopup="listbox"
    :aria-expanded="open" :aria-controls="`${uid}-listbox`" :aria-activedescendant="activeOptionId"
    :aria-label="label" :disabled="disabled" :class="[$style.trigger, { [$style.open]: open }]"
    @click="open ? closeMenu() : openMenu()" @keydown="onKeydown"
  >
    <span class="truncate">{{ selectedLabel }}</span>
    <OctIcon name="chevron-down" :size="14" :class="$style.chevron" />
  </button>

  <Teleport to="body">
    <Transition v-bind="transition">
      <div v-if="open" :id="`${uid}-listbox`" ref="menuEl" role="listbox" :aria-label="label" :class="$style.menu" :style="menuStyle">
        <div
          v-for="(option, index) in options" :id="`${uid}-opt-${index}`" :key="option.value"
          role="option" :aria-selected="option.value === model" :data-active="index === activeIndex || undefined"
          :class="[$style.option, { [$style.active]: index === activeIndex, [$style.selected]: option.value === model }]"
          @mousedown.prevent @mousemove="activeIndex = index" @click="selectIndex(index)"
        >
          <span class="truncate">{{ option.label }}</span>
          <OctIcon v-if="option.value === model" name="check" :size="14" :class="$style.check" />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style module>
.trigger {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  height: 32px;
  padding: 0 var(--space-2) 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-subtle);
  color: var(--color-text);
  font-size: var(--type-body-sm-size);
  line-height: var(--type-body-sm-line);
  white-space: nowrap;
  transition: border-color var(--motion-fast) var(--motion-ease-out);
}
.trigger:hover:not(:disabled),
.trigger.open,
.trigger:focus-visible {
  border-color: var(--color-border-strong);
  border-radius: var(--radius-md);
}
.trigger:disabled {
  opacity: 0.45;
}
.chevron {
  color: var(--color-text-subtle);
}
.menu {
  position: fixed;
  z-index: 90;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: var(--space-1);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-popover);
}
.option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  height: 32px;
  padding: 0 var(--space-2);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-size: var(--type-body-sm-size);
  line-height: var(--type-body-sm-line);
  white-space: nowrap;
  transition: background-color var(--motion-fast) var(--motion-ease-out), color var(--motion-fast) var(--motion-ease-out);
}
.option.active {
  background: var(--color-surface-subtle);
  color: var(--color-text);
}
.option.selected {
  color: var(--color-text);
  font-weight: var(--type-body-medium-weight);
}
.option.selected.active {
  background: var(--color-surface-muted);
}
.check {
  color: var(--color-text);
}
</style>
