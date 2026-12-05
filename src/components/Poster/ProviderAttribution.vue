<template>
    <!-- Required notice of every data source whose data the page shows (TMDB terms, TVmaze CC BY-SA, ...). -->
    <div v-if="items.length" class="shelf_provider_attribution">
        <span>{{ $t('shelf.components.provider_attribution.prefix') }}</span>
        <span v-for="item in items" :key="item.provider ?? item.name" class="shelf_provider_attribution_item">
            <a :href="item.attribution?.url ?? item.url" target="_blank" rel="noopener noreferrer">{{ item.attribution?.name ?? item.name ?? item.label }}</a>
            <span v-if="item.attribution?.notice ?? item.notice">: {{ item.attribution?.notice ?? item.notice }}</span>
        </span>
    </div>
</template>

<script setup>
defineProps({
    // Either the title detail's attributions ({ provider, name, notice, url }) or provider descriptions ({ name, label, attribution }).
    items: { type: Array, default: () => [] },
});
</script>

<style lang="scss" scoped>
.shelf_provider_attribution {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    margin-top: 16px;
    font-size: 12px;
    color: #888;
}
</style>
