<template>
    <!-- A wall of poster cards; paging comes from the backend (load more / page change is emitted). -->
    <!-- The first page masks the wall; a further page masks only the load more row, where the user is looking. -->
    <div v-loading="loading && !items.length" class="shelf_poster_wall_root">
        <div v-if="items.length" class="shelf_poster_wall" :style="{ gridTemplateColumns: `repeat(auto-fill, minmax(${minWidth}px, 1fr))` }">
            <PosterCard v-for="item in items" :key="item.key ?? item.id" :card="item" :type-options="typeOptions" :status-options="statusOptions" :compact="compact" @open="emit('open', item)">
                <template v-if="$slots.actions" #actions="{ card }">
                    <slot name="actions" :card="card" />
                </template>
                <template v-if="$slots.extra" #extra="{ card }">
                    <slot name="extra" :card="card" />
                </template>
                <template v-if="$slots.footer" #footer="{ card }">
                    <slot name="footer" :card="card" />
                </template>
            </PosterCard>
        </div>
        <AEmpty v-else-if="!loading" :description="emptyText || $t('shelf.components.poster_wall.empty')" />
        <div v-if="hasMore" v-loading="loading && items.length > 0" class="shelf_poster_wall_more">
            <AButton :disabled="loading" @click="emit('load-more')">{{ $t('shelf.components.poster_wall.load_more') }}</AButton>
        </div>
    </div>
</template>

<script setup>
import { Button as AButton, Empty as AEmpty } from 'ant-design-vue';
import PosterCard from './PosterCard.vue';

defineProps({
    items: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    hasMore: { type: Boolean, default: false },
    emptyText: { type: String, default: '' },
    typeOptions: { type: Array, default: () => [] },
    statusOptions: { type: Array, default: () => [] },
    minWidth: { type: Number, default: 150 },
    compact: { type: Boolean, default: false },
});

const emit = defineEmits(['open', 'load-more']);
</script>

<style lang="scss" scoped>
// Room for the loading mask before the first page arrives.
.shelf_poster_wall_root {
    min-height: 200px;
}

.shelf_poster_wall {
    display: grid;
    gap: 14px;
}

.shelf_poster_wall_more {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 56px;
    margin-top: 16px;
}
</style>
