<script setup lang="ts">
import { computed } from 'vue';
import CollapsibleSection from '../CollapsibleSection.vue';
import DataTable from '../DataTable.vue';
import type { TableColumn } from '../../services/table';

interface GenericRow {
    field: string;
    value: string;
}

const props = defineProps<{
    data: Record<string, unknown>;
}>();

const rows = computed(function(): GenericRow[] {
    const value: unknown = props.data;

    if (typeof value !== 'object') throw new TypeError('the panel data must be a record, not ' + typeof value);
    if (value === null) throw new TypeError('the panel data must be a record, not null');
    if (Array.isArray(value)) throw new TypeError('the panel data must be a record, not a list');

    const record = value as Record<string, unknown>;

    return Object.keys(record).map(function(field) {
        return { field: field, value: value_format(record[field]) };
    });
});

const columns: TableColumn<GenericRow>[] = [
    {
        accessorKey: 'field',
        header: 'Field',
        enableSorting: false,
        meta: { headerClass: 'w-32! sm:w-48!', cellClass: 'w-32 sm:w-48 text-ks-muted font-semibold' },
    },
    {
        accessorKey: 'value',
        header: 'Value',
        enableSorting: false,
        meta: { cellClass: 'font-mono whitespace-pre-wrap break-all' },
    },
];

function value_format(value: unknown): string {
    if (typeof value === 'string') return value;

    const text = JSON.stringify(value, null, 4) as string | undefined;

    if (typeof text !== 'string') throw new TypeError('a panel value is not JSON: ' + typeof value);

    return text;
}
</script>

<template>
    <div>
        <CollapsibleSection
            v-if="rows.length"
            title="Data"
            :value_copy="data"
        >
            <DataTable
                :columns="columns"
                :data="rows"
                width_minimum="300px"
            />
        </CollapsibleSection>
        <div v-else class="py-10 text-center text-ks-muted italic">No data recorded</div>
    </div>
</template>
