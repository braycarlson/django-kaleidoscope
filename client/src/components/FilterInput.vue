<script setup lang="ts">
import { Search } from 'lucide-vue-next';

withDefaults(defineProps<{
    placeholder?: string;
}>(), {
    placeholder: 'Filter...',
});

const model = defineModel<string>({ default: '' });
</script>

<template>
    <div class="w-full sm:w-auto relative flex items-center">
        <Search :size="14" class="absolute left-2.5 text-ks-faint" />
        <input
            v-model="model"
            type="text"
            :placeholder="placeholder"
            class="pl-8 pr-3 py-1 bg-ks-raised border border-ks-line rounded-sm text-[13px] placeholder:text-ks-faint outline-hidden focus:border-ks-accent/60 w-full sm:w-56"
        >
    </div>
</template>
