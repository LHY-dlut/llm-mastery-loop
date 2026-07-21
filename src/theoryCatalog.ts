import { ALL_EXTERNAL_TOPICS, GRANDMASTER_TRACKS, PRESET_THEORY_TASKS } from "./data";
import { buildUnifiedTheoryCatalog } from "./sourceBindings";
import { SUPPLEMENTAL_CORE_TASKS } from "./data/supplementalSources";

export const UNIFIED_THEORY_CATALOG = buildUnifiedTheoryCatalog(
  [
    ...PRESET_THEORY_TASKS,
    ...GRANDMASTER_TRACKS.flatMap((track) => track.tasks.map((task) => ({ ...task, track: task.track || track.trackId }))),
    ...SUPPLEMENTAL_CORE_TASKS,
  ],
  ALL_EXTERNAL_TOPICS,
);

export const TOTAL_UNIFIED_THEORY_TOPICS = UNIFIED_THEORY_CATALOG.length;
