<template>
    <button type="button" class="shelf_person_chip" :aria-label="$t('shelf.components.person_chip.open', { name: person.name })" @click="emit('open', person)">
        <AAvatar :src="person.avatar_url || undefined" :size="56">{{ (person.name ?? '?').slice(0, 1) }}</AAvatar>
        <span class="shelf_person_chip_name" :title="person.name">{{ person.name }}</span>
        <span class="shelf_person_chip_role">{{ person.character_name || roleLabel }}</span>
    </button>
</template>

<script setup>
import { computed } from 'vue';
import { Avatar as AAvatar } from 'ant-design-vue';
import { getLabelFromValue } from '@plugin-platform/core-ui';

const props = defineProps({
    person: { type: Object, required: true },
    roleOptions: { type: Array, default: () => [] },
});

const emit = defineEmits(['open']);

const roleLabel = computed(() => (props.person.role ? getLabelFromValue(props.person.role, props.roleOptions) || props.person.role : ''));
</script>

<style lang="scss" scoped>
.shelf_person_chip {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    width: 96px;
    padding: 6px 4px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    cursor: pointer;

    &:hover,
    &:focus-visible {
        background: rgb(0 0 0 / 5%);
        outline: none;
    }
}

.shelf_person_chip_name,
.shelf_person_chip_role {
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 12px;
}

.shelf_person_chip_role {
    color: #888;
}
</style>
