<template>
    <!-- Top of a detail page: a wide banner behind the poster, name and the page's own actions. -->
    <div class="shelf_banner_hero" :style="bannerUrl ? { backgroundImage: `url(${bannerUrl})` } : {}">
        <div class="shelf_banner_hero_shade">
            <div class="shelf_banner_hero_poster">
                <img v-if="posterUrl" :src="posterUrl" :alt="name" referrerpolicy="no-referrer" />
                <div v-else class="shelf_banner_hero_placeholder">{{ (name ?? '?').slice(0, 2) }}</div>
            </div>
            <div class="shelf_banner_hero_body">
                <h2 class="shelf_banner_hero_name">{{ name }}</h2>
                <div v-if="subtitle" class="shelf_banner_hero_subtitle">{{ subtitle }}</div>
                <div class="shelf_banner_hero_meta">
                    <slot name="meta" />
                </div>
                <div class="shelf_banner_hero_actions">
                    <slot name="actions" />
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
defineProps({
    name: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    posterUrl: { type: String, default: null },
    bannerUrl: { type: String, default: null },
});
</script>

<style lang="scss" scoped>
.shelf_banner_hero {
    border-radius: 10px;
    overflow: hidden;
    background-color: #1f1f1f;
    background-size: cover;
    background-position: center 25%;
}

.shelf_banner_hero_shade {
    display: flex;
    gap: 20px;
    padding: 20px;
    background: linear-gradient(90deg, rgb(0 0 0 / 82%) 0%, rgb(0 0 0 / 55%) 60%, rgb(0 0 0 / 30%) 100%);
    color: #fff;
}

.shelf_banner_hero_poster {
    flex: 0 0 160px;
    aspect-ratio: 2 / 3;
    border-radius: 8px;
    overflow: hidden;
    background: #333;

    img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
}

.shelf_banner_hero_placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    font-size: 32px;
    color: #aaa;
}

.shelf_banner_hero_body {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
}

.shelf_banner_hero_name {
    margin: 0;
    color: #fff;
}

.shelf_banner_hero_subtitle {
    color: #ccc;
}

.shelf_banner_hero_meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;

    // Uncoloured tags keep their dark default text, unreadable on the dark banner.
    :deep(.ant-tag:not([class*='ant-tag-'])),
    :deep(.ant-tag-default) {
        color: #fff;
        background: rgb(255 255 255 / 16%);
        border-color: rgb(255 255 255 / 35%);
    }
}

.shelf_banner_hero_actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: auto;
}
</style>
