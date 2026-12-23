import type { CmsExperienceOverride } from '@/lib/cms/types'

// Changes of an experience page put aside when the browser left without letting the
// page ask (two Backs in a row), by slug. They are given back when the page opens
// again, unless it was saved elsewhere meanwhile.
export const heldChanges = new Map<string, { base: CmsExperienceOverride | undefined; override: CmsExperienceOverride }>()
