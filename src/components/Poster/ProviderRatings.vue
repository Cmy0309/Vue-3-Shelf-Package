<template>
    <!-- Each data source's own score of the title (0-10), linking to its page there. -->
    <span v-if="items.length" class="shelf_provider_ratings">
        <a v-for="item in items" :key="item.provider" :href="item.url" target="_blank" rel="noopener noreferrer" :title="countText(item)">
            <ATag color="gold" class="shelf_provider_ratings_tag">
                <StarFilled />
                {{ $t('shelf.components.provider_ratings.score', { provider: item.provider_label, score: Number(item.rating).toFixed(1) }) }}
                <span v-if="item.rating_count" class="shelf_provider_ratings_count">{{ $t('shelf.components.provider_ratings.count', { count: compact(item.rating_count) }) }}</span>
            </ATag>
        </a>
    </span>
</template>

<script setup>
import { Tag as ATag } from 'ant-design-vue';
import { StarFilled } from '@ant-design/icons-vue';
import { getI18nInstance } from '@plugin-platform/core-ui';

defineProps({
    // { provider, provider_label, rating, rating_count, url } from the title detail or the preview.
    items: { type: Array, default: () => [] },
});

const i18n = getI18nInstance();

const compact = (value) => new Intl.NumberFormat(i18n.global.locale.value ?? i18n.global.locale, { notation: 'compact' }).format(value);

const countText = (item) => (item.rating_count ? i18n.global.t('shelf.components.provider_ratings.votes', { count: item.rating_count }) : '');
</script>

<style lang="scss" scoped>
.shelf_provider_ratings {
    display: contents;
}

.shelf_provider_ratings_tag {
    cursor: pointer;
}

.shelf_provider_ratings_count {
    opacity: 0.7;
}
</style>
