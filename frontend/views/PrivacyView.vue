<script setup lang="ts">import { useI18n } from "vue-i18n"; const { t } = useI18n();</script>
<template><article class="prose"><h1>{{ t('privacy.title') }}</h1><p v-for="key in ['purpose', 'product', 'personal', 'local', 'limits', 'delete']" :key="key">{{ t(`privacy.${key}`) }}</p></article></template>
