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
        <!-- infinite: the next page loads when this row scrolls into view; otherwise a Load More button. -->
        <div v-if="hasMore" ref="moreRef" v-loading="loading && items.length > 0" class="shelf_poster_wall_more">
            <AButton v-if="!infinite" :disabled="loading" @click="emit('load-more')">{{ $t('shelf.components.poster_wall.load_more') }}</AButton>
        </div>
    </div>
</template>

<script setup>
import { onBeforeUnmount, ref, watch } from 'vue';
import { Button as AButton, Empty as AEmpty } from 'ant-design-vue';
import PosterCard from './PosterCard.vue';

const props = defineProps({
    items: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    hasMore: { type: Boolean, default: false },
    emptyText: { type: String, default: '' },
    typeOptions: { type: Array, default: () => [] },
    statusOptions: { type: Array, default: () => [] },
    minWidth: { type: Number, default: 150 },
    compact: { type: Boolean, default: false },
    // Load the next page on scroll instead of the button (setting shelf_infinite_scroll).
    infinite: { type: Boolean, default: false },
});

const emit = defineEmits(['open', 'load-more']);

const moreRef = ref(null);
const moreVisible = ref(false);
let observer = null;

const observe = (element) => {
    observer?.disconnect();
    observer = null;
    moreVisible.value = false;
    if (!element || !props.infinite) return;
    observer = new IntersectionObserver(([entry]) => (moreVisible.value = entry.isIntersecting), { rootMargin: '0px 0px 300px 0px' });
    observer.observe(element);
};

watch([moreRef, () => props.infinite], ([element]) => observe(element));

// Also after a page arrives: a short page leaves the row in view, so the next one is asked for at once.
watch([moreVisible, () => props.loading, () => props.hasMore], ([visible, loading, hasMore]) => {
    if (props.infinite && visible && hasMore && !loading && props.items.length) emit('load-more');
});

onBeforeUnmount(() => observer?.disconnect());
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
