<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { fineliConfig } from "../../backend/integrations/fineli/config";
const { t } = useI18n();
</script>
<template>
  <div class="stack hint"><p><a :href="fineliConfig.sourceUrl" target="_blank" rel="noreferrer">{{ t('fineli.source') }}</a> — <a :href="fineliConfig.licenseUrl" target="_blank" rel="noreferrer">{{ t('fineli.license') }}</a></p><p>{{ t('fineli.reference') }} {{ t('fineli.independent') }}</p></div>
</template>
