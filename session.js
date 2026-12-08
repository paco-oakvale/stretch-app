// Pliability-style randomized guided stretching session engine, hold-loop mapper, and Web Audio singing-bowl coach.
import { getAccountNamespace } from "./auth.js?v=61";

// Natural Pliability posture progression so you never bounce awkwardly up and down off the mat
const FLOW_ORDER = {
  "Standing": 0,
  "Kneeling": 1,
  "Lunges & hips": 2,
  "Saddles": 3,
  "Seated": 4,
  "Lying down": 5,
};

const FOCUS_FILTERS = {
  full: () => true,
  hips: (e) => ["Lunges & hips", "Saddles"].includes(e.family) || ["frog", "figure4", "happy_baby", "seated_straddle", "bound_angle", "half_seated_frog", "single_leg_fold", "seated_cross_shin", "down_dog", "wide_down_dog", "standing_fold"].includes(e.id),
  upper: (e) => ["childs_shoulders", "puppy_dog", "wrist_leans", "flipped_palm", "thread_needle", "thread_flat_needle", "double_flat_needle", "twisted_cross", "rack", "eagle", "archer", "saddle_archer", "standing_half_moon"].includes(e.id),
  spine: (e) => ["childs_pose", "cat_pose", "cow_pose", "thread_needle", "supine_twist", "double_knee_twist", "banana", "sphinx", "cross_body_twist", "standing_fold", "standing_half_moon", "down_dog"].includes(e.id),
  recovery: (e) => ["Lying down", "Seated"].includes(e.family) || ["childs_pose", "puppy_dog", "pigeon", "frog"].includes(e.id),
};

// Group closely related pose variations so a single 20-min session stays diverse (no 3 lizards in one routine!)
function poseCluster(id) {
  if (id.includes("lizard")) return "lizard";
  if (id.includes("dragon") || id === "fragon") return "dragon";
  if (id.includes("saddle")) return "saddle";
  if (id.includes("childs")) return "childs";
  if (id.includes("down_dog")) return "down_dog";
  if (id.includes("needle")) return "needle";
  if (id.includes("twist")) return "twist";
  if (id === "cat_pose" || id === "cow_pose") return "cat_cow";
  if (id === "wrist_leans" || id === "flipped_palm") return "wrists";
  return id;
}

export function findHoldWindow(ex) {
  const ph = ex.phases || [];
  if (!ph.length) return { start: ex.duration * 0.25, end: ex.duration * 0.75, label: "Hold" };
  const hold = ph.reduce((best, p) => ((p.end - p.start) > (best.end - best.start) ? p : best), ph[0]);
  return { start: hold.start, end: hold.end, label: hold.label };
}

// Anatomical programming zones for authentic Pliability 4-Phase Full-Body sessions
const ZONE_MAP = {
  // Phase 1: Warm-Up & Spine Prep
  standing_half_moon: "prep", standing_fold: "prep", bear: "prep",
  cat_pose: "prep", cow_pose: "prep", childs_pose: "prep",
  down_dog: "prep", wide_down_dog: "prep",
  // Phase 2: Hips, Glutes & Lower Body
  dragon: "lower", low_dragon: "lower", pigeon: "lower",
  lizard: "lower", leaning_lizard: "lower", twisted_lizard: "lower",
  fragon: "lower", frog: "lower", half_front_split: "lower",
  bound_angle: "lower", seated_cross_shin: "lower", seated_straddle: "lower",
  single_leg_fold: "lower", half_seated_frog: "lower",
  figure4: "lower", happy_baby: "lower",
  tall_saddle: "lower", saddle: "lower", half_saddle: "lower", toe_saddle: "lower",
  // Phase 3: Shoulders, Chest & Spine Decompression
  eagle: "upper", archer: "upper", saddle_archer: "upper", rack: "upper",
  thread_needle: "upper", childs_shoulders: "upper", puppy_dog: "upper",
  wrist_leans: "upper", flipped_palm: "upper",
  sphinx: "spine", thread_flat_needle: "upper", double_flat_needle: "upper", twisted_cross: "upper",
  cross_body_twist: "spine", double_knee_twist: "spine", supine_twist: "spine", banana: "spine",
  // Phase 4: Rebound
  breathing: "rebound",
};

export const ZONE_LABELS = {
  prep: "Warm-Up",
  lower: "Hips & Legs",
  upper: "Shoulders",
  spine: "Spine & Twist",
  rebound: "Rebound",
};

export function getPoseZone(id) {
  return ZONE_MAP[id] || "lower";
}

// Deterministic seeded PRNG (mulberry32) so each calendar day drops a consistent fresh routine
function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seedStr) {
  let a = hashStr(seedStr);
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dateISOOffset(dayDelta = 0) {
  const d = new Date(Date.now() + dayDelta * 86400000);
  return d.toISOString().slice(0, 10);
}

export function formatTodayLabel() {
  try {
    return new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
  } catch {
    return dateISOOffset(0);
  }
}

function pickRandom(arr, rng = Math.random) {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffleArr(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const LEVEL_ALLOW = {
  gentle: new Set(["gentle"]),
  balanced: new Set(["gentle", "moderate"]),
  full: new Set(["gentle", "moderate", "deep"]),
};

export function filterBySafety(exercises, { intensity = "gentle", kneeFriendly = false } = {}) {
  const allow = LEVEL_ALLOW[intensity] || LEVEL_ALLOW.gentle;
  return exercises.filter((e) => {
    if (!allow.has(e.level || "moderate")) return false;
    if (kneeFriendly && e.kneeFriendly === false) return false;
    return true;
  });
}

function buildCoreRoutine(exercises, { targetMinutes, focus, intensity, kneeFriendly, seedKey, avoidIds = new Set() }) {
  const rng = makeRng(seedKey);
  const targetSec = targetMinutes * 60;
  const filterFn = FOCUS_FILTERS[focus] || FOCUS_FILTERS.full;
  const breathing = exercises.find((e) => e.id === "breathing");
  const safeAll = filterBySafety(exercises, { intensity, kneeFriendly });
  let pool = safeAll.filter((e) => e.id !== "breathing" && filterFn(e));
  if (pool.length < 5) {
    const extra = safeAll.filter((e) => e.id !== "breathing" && !pool.some((p) => p.id === e.id));
    pool = [...pool, ...extra];
  }
  // For 40-min deep sessions, if gentle+kneeFriendly pool is compact, include all safe exercises so we never run dry
  if (targetMinutes >= 35 && pool.length < 11) {
    const extra = filterBySafety(exercises, { intensity: intensity === "gentle" ? "balanced" : intensity, kneeFriendly })
      .filter((e) => e.id !== "breathing" && !pool.some((p) => p.id === e.id));
    pool = [...pool, ...extra];
  }

  const includeRebound = !!breathing && targetMinutes >= 15;
  const reboundSec = includeRebound
    ? (targetMinutes >= 40 ? 210 : (targetMinutes >= 30 ? 150 : (targetMinutes >= 20 ? 120 : 90)))
    : 0;
  const workBudget = Math.max(420, targetSec - reboundSec);

  const chosen = [];
  const usedIds = new Set();
  const clusterCounts = {};
  const zoneCounts = { prep: 0, lower: 0, upper: 0, spine: 0 };
  let accSec = 0;

  // Authentic Pliability Full-Body Zone Quotas (scales naturally between 15m, 20m Daily, 30m, and 40m Deep/Warrior!)
  const zoneQuota = focus === "full"
    ? (targetMinutes >= 38
        ? { prep: 2, lower: 5, upper: 2, spine: 3 }
        : targetMinutes >= 28
          ? { prep: 1, lower: 4, upper: 2, spine: 2 }
          : targetMinutes >= 18
            ? { prep: 1, lower: 2, upper: 1, spine: 2 }
            : { prep: 1, lower: 2, upper: 1, spine: 1 })
    : null;

  const shuffled = shuffleArr(pool, rng);
  const candidates = () => shuffled.filter((e) => !usedIds.has(e.id));

  let guard = 0;
  while (accSec < workBudget - 70 && guard++ < 120) {
    const rem = workBudget - accSec;
    const avail = candidates();
    if (!avail.length) break;

    const scored = avail.map((e) => {
      const cl = poseCluster(e.id);
      const z = getPoseZone(e.id);
      const cPen = (clusterCounts[cl] || 0) * 14;
      const yesterdayPen = avoidIds.has(e.id) ? 5.5 : 0;
      let zoneBonus = 0;
      if (zoneQuota) {
        const deficit = (zoneQuota[z] || 0) - (zoneCounts[z] || 0);
        zoneBonus = deficit > 0 ? -9 * deficit : 4;
      }
      const sizePen = e.sided && rem < 190 ? 10 : 0;
      return { e, score: cPen + yesterdayPen + zoneBonus + sizePen + rng() * 2.4 };
    });
    scored.sort((a, b) => a.score - b.score);
    const pick = scored[0].e;
    const z = getPoseZone(pick.id);

    let perSideSec;
    if (pick.sided) {
      // Pliability hold lengths: 90s or 120s per side (longer 2-min holds slightly favored in 40m Deep sessions)
      const opts = rem >= 260 ? (targetMinutes >= 35 ? [90, 120, 120] : [90, 120]) : [90];
      perSideSec = pickRandom(opts, rng);
      const totalPair = perSideSec * 2 + 12;
      if (accSec + totalPair > workBudget + 85 && chosen.length >= 4) {
        const uni = avail.find((x) => !x.sided && (clusterCounts[poseCluster(x.id)] || 0) === 0);
        if (uni) {
          const d = Math.max(120, Math.min(180, Math.round(rem / 30) * 30));
          chosen.push({ ex: uni, perSideSec: d, zone: getPoseZone(uni.id) });
          usedIds.add(uni.id);
          accSec += d + 15;
          break;
        }
      }
      chosen.push({ ex: pick, perSideSec, zone: z });
      accSec += totalPair + 15;
    } else {
      const opts = targetMinutes >= 35 ? [120, 150, 180] : [120, 150, 180];
      perSideSec = pickRandom(opts, rng);
      if (z === "prep" && targetMinutes <= 20) perSideSec = 120;
      else if (rem < 165) perSideSec = 120;
      else if (rem < 195) perSideSec = 150;
      chosen.push({ ex: pick, perSideSec, zone: z });
      accSec += perSideSec + 15;
    }

    usedIds.add(pick.id);
    const cl = poseCluster(pick.id);
    clusterCounts[cl] = (clusterCounts[cl] || 0) + 1;
    zoneCounts[z] = (zoneCounts[z] || 0) + 1;
  }

  // Natural Pliability flow progression: Standing -> Kneeling -> Lunges/Hips -> Saddles -> Seated -> Lying -> Rebound
  // Keeps transitions smooth (zero bouncing up and down off the floor!)
  chosen.sort((a, b) => {
    const fa = FLOW_ORDER[a.ex.family] ?? 3;
    const fb = FLOW_ORDER[b.ex.family] ?? 3;
    if (fa !== fb) return fa - fb;
    const za = a.zone === "prep" ? 0 : (a.zone === "lower" ? 1 : 2);
    const zb = b.zone === "prep" ? 0 : (b.zone === "lower" ? 1 : 2);
    return za - zb;
  });

  if (includeRebound) {
    chosen.push({ ex: breathing, perSideSec: reboundSec, isRebound: true, zone: "rebound" });
  }
  return chosen;
}

/**
 * Generate a Pliability-style Daily Drop session (~20 min standard or ~40 min Deep Full Body),
 * deterministically seeded per calendar day so each day brings a fresh full-body mix that avoids
 * repeating yesterday's exact sequence. Passing `mixOffset > 0` shuffles a brand-new alternative mix.
 */
export function generateSession(exercises, {
  targetMinutes = 20, focus = "full", intensity = "gentle", kneeFriendly = false, mixOffset = 0,
} = {}) {
  const today = dateISOOffset(0);
  const yesterday = dateISOOffset(-1);
  const baseKey = `${focus}:${targetMinutes}:${intensity}:${kneeFriendly ? 1 : 0}`;

  // Compute yesterday's pose set so today's daily mix stays genuinely varied day-to-day
  let avoidIds = new Set();
  if (mixOffset === 0) {
    const yItems = buildCoreRoutine(exercises, {
      targetMinutes, focus, intensity, kneeFriendly, seedKey: `${yesterday}:${baseKey}:0`,
    });
    avoidIds = new Set(yItems.filter((x) => !x.isRebound).map((x) => x.ex.id));
  }

  const chosen = buildCoreRoutine(exercises, {
    targetMinutes, focus, intensity, kneeFriendly,
    seedKey: `${today}:${baseKey}:${mixOffset}`,
    avoidIds,
  });

  const meta = FOCUS_META[focus] || FOCUS_META.full;
  const title = (focus === "full" && targetMinutes >= 38)
    ? "Deep Full-Body Flow"
    : meta.title;
  return buildSessionPlan(chosen, targetMinutes, focus, {
    intensity, kneeFriendly, title, isDailyDrop: mixOffset === 0,
  });
}

/**
 * Expand high-level exercise items into concrete sequential steps (splitting bilateral exercises into Right -> Switch -> Left).
 * Uses unhurried 15s pose transitions / 12s side switches for comfortable floor transitions.
 */
export function buildSessionPlan(items, targetMinutes, focus, opts = {}) {
  const steps = [];
  items.forEach((item, groupIdx) => {
    const { ex, perSideSec, isRebound } = item;
    if (ex.sided) {
      steps.push({
        groupIdx, ex, side: "R", duration: perSideSec, transitionBefore: groupIdx === 0 ? 0 : 15,
        transitionLabel: groupIdx === 0 ? "" : `Up next · ${ex.title}`, isRebound: !!isRebound,
      });
      steps.push({
        groupIdx, ex, side: "L", duration: perSideSec, transitionBefore: 12,
        transitionLabel: `Switch sides · ${ex.title} (Left)`, isRebound: !!isRebound,
      });
    } else {
      steps.push({
        groupIdx, ex, side: "", duration: perSideSec, transitionBefore: groupIdx === 0 ? 0 : 15,
        transitionLabel: groupIdx === 0 ? "" : (isRebound ? "Final Rebound · Breathing" : `Up next · ${ex.title}`),
        isRebound: !!isRebound,
      });
    }
  });
  const totalSec = steps.reduce((s, st) => s + st.duration + st.transitionBefore, 0);
  return {
    items, steps, totalSec, targetMinutes, focus,
    intensity: opts.intensity || "gentle",
    kneeFriendly: !!opts.kneeFriendly,
    title: opts.title || (FOCUS_META[focus]?.title || "Daily Mobility Flow"),
    programId: opts.programId || null,
  };
}

export function swapSessionItem(plan, itemIdx, allExercises) {
  const curItem = plan.items[itemIdx];
  if (!curItem) return plan;
  const used = new Set(plan.items.map((x) => x.ex.id));
  const filterFn = FOCUS_FILTERS[plan.focus] || FOCUS_FILTERS.full;
  const safeAll = filterBySafety(allExercises, { intensity: plan.intensity, kneeFriendly: plan.kneeFriendly });
  let pool = safeAll.filter((e) => !used.has(e.id) && e.id !== "breathing" && filterFn(e) && e.sided === curItem.ex.sided);
  if (!pool.length) pool = safeAll.filter((e) => !used.has(e.id) && e.id !== "breathing");
  if (!pool.length) pool = allExercises.filter((e) => !used.has(e.id) && e.id !== "breathing");
  if (!pool.length) return plan;
  const replacement = pickRandom(pool);
  const nextItems = plan.items.slice();
  const nextPerSide = replacement.sided ? Math.min(120, Math.max(90, curItem.perSideSec)) : Math.max(120, Math.min(180, curItem.perSideSec));
  nextItems[itemIdx] = { ex: replacement, perSideSec: nextPerSide, isRebound: curItem.isRebound };
  return buildSessionPlan(nextItems, plan.targetMinutes, plan.focus, {
    intensity: plan.intensity, kneeFriendly: plan.kneeFriendly, title: plan.title, programId: plan.programId,
  });
}

// Curated Senior-Friendly & Pliability-Style Guided Programs
export const PROGRAMS = [
  {
    id: "gentle_morning",
    title: "Gentle Morning Wake-Up",
    tag: "Knee-Friendly · Standing & Seated",
    desc: "Ease morning stiffness in your spine, shoulders, and hamstrings without kneeling on the floor.",
    kneeFriendly: true,
    level: "gentle",
    poses: [
      ["standing_half_moon", 90],
      ["standing_fold", 120],
      ["bear", 120],
      ["eagle", 90],
      ["rack", 120],
      ["breathing", 120],
    ],
  },
  {
    id: "happy_hips",
    title: "Happy Hips & Lower Back",
    tag: "Knee-Friendly · Gentle Floor Relief",
    desc: "Unwind tight hips, glutes, and lower back tension with slow, supported seated and lying holds.",
    kneeFriendly: true,
    level: "gentle",
    poses: [
      ["bound_angle", 150],
      ["seated_cross_shin", 90],
      ["figure4", 120],
      ["double_knee_twist", 120],
      ["happy_baby", 120],
      ["breathing", 120],
    ],
  },
  {
    id: "posture_reset",
    title: "Posture & Shoulder Relief",
    tag: "Knee-Friendly · Upper Body & Neck",
    desc: "Open rounded shoulders, tight chest muscles, and stiff upper backs from sitting or reading.",
    kneeFriendly: true,
    level: "gentle",
    poses: [
      ["standing_half_moon", 90],
      ["eagle", 90],
      ["archer", 90],
      ["rack", 150],
      ["sphinx", 150],
      ["banana", 90],
      ["breathing", 120],
    ],
  },
  {
    id: "zero_knee_full",
    title: "Zero-Knee Full Body Flow",
    tag: "100% Knee-Safe · 20 Min Complete",
    desc: "A full head-to-toe mobility routine designed specifically for sensitive knees — zero kneeling.",
    kneeFriendly: true,
    level: "gentle",
    poses: [
      ["standing_half_moon", 90],
      ["standing_fold", 150],
      ["single_leg_fold", 90],
      ["cross_body_twist", 90],
      ["figure4", 120],
      ["supine_twist", 90],
      ["breathing", 120],
    ],
  },
  {
    id: "evening_unwind",
    title: "Evening Wind-Down & Sleep",
    tag: "Knee-Friendly · All Lying Down",
    desc: "Slow nervous-system down-regulation on your back before bed. Long exhales, zero strain.",
    kneeFriendly: true,
    level: "gentle",
    poses: [
      ["banana", 90],
      ["figure4", 120],
      ["double_knee_twist", 120],
      ["happy_baby", 150],
      ["breathing", 180],
    ],
  },
  {
    id: "spine_mobility",
    title: "Supple Spine & Core Flow",
    tag: "Balanced · Cushioned Knees",
    desc: "Gentle Cat-Cow, Thread the Needle, and supported twists to keep your back feeling young.",
    kneeFriendly: false,
    level: "gentle",
    poses: [
      ["cat_pose", 120],
      ["cow_pose", 120],
      ["thread_needle", 90],
      ["childs_pose", 150],
      ["sphinx", 120],
      ["double_knee_twist", 120],
      ["breathing", 120],
    ],
  },
];

export function buildProgramPlan(programId, exercises) {
  const prog = PROGRAMS.find((p) => p.id === programId);
  if (!prog) return generateSession(exercises);
  const items = [];
  for (const [id, perSideSec] of prog.poses) {
    const ex = exercises.find((e) => e.id === id);
    if (ex) items.push({ ex, perSideSec, isRebound: id === "breathing" });
  }
  const mins = Math.round(items.reduce((s, it) => s + (it.ex.sided ? it.perSideSec * 2 : it.perSideSec), 0) / 60);
  return buildSessionPlan(items, mins, "full", {
    intensity: prog.level,
    kneeFriendly: prog.kneeFriendly,
    title: prog.title,
    programId: prog.id,
  });
}

export function buildSinglePosePlan(ex, perSideSec = 120) {
  return buildSessionPlan([{ ex, perSideSec, isRebound: false }], Math.round((ex.sided ? perSideSec * 2 : perSideSec) / 60), "full", {
    intensity: ex.level || "gentle",
    kneeFriendly: !!ex.kneeFriendly,
    title: `${ex.title} Practice`,
  });
}

/**
 * Maps an extended 2-3 minute Pliability pose timer (elapsedSec in [0, totalPoseSec])
 * onto the clip's Entry -> Breathing Hold Loop -> Exit timeline!
 */
export function mapPoseTimeToClipTime(ex, elapsedSec, totalPoseSec) {
  const hold = findHoldWindow(ex);
  const dur = ex.duration || 20;
  const entryDur = Math.max(1.5, hold.start);
  const exitDur = Math.max(1.5, dur - hold.end);

  if (totalPoseSec <= entryDur + exitDur + 1) {
    const t = Math.min(dur - 0.01, (elapsedSec / Math.max(totalPoseSec, 0.1)) * dur);
    return { clipTime: t, stage: "hold", holdProgress: elapsedSec / Math.max(totalPoseSec, 0.1) };
  }

  if (elapsedSec < entryDur) {
    return { clipTime: elapsedSec, stage: "entry", holdProgress: 0 };
  }

  const exitStart = totalPoseSec - exitDur;
  if (elapsedSec >= exitStart) {
    const exEl = elapsedSec - exitStart;
    return { clipTime: Math.min(dur - 0.01, hold.end + exEl), stage: "exit", holdProgress: 1 };
  }

  // Deep extended hold: gently ping-pong slowly inside the middle of the hold window (subtle breathing motion!)
  const holdBudget = exitStart - entryDur;
  const hEl = elapsedSec - entryDur;
  const pad = Math.min(0.8, (hold.end - hold.start) * 0.12);
  const a = hold.start + pad;
  const b = Math.max(a + 0.5, hold.end - pad);
  const span = b - a;
  // Smooth cosine breathing oscillation (~10s half-cycle) so the figure breathes calmly inside the hold
  const phase = (hEl / Math.max(span * 2.2, 8.0)) * Math.PI;
  const u = 0.5 - 0.5 * Math.cos(phase);
  return { clipTime: a + u * span, stage: "hold", holdProgress: hEl / Math.max(holdBudget, 0.1) };
}

export function formatClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

/**
 * Pure Web Audio Tibetan singing-bowl chimes + optional calm SpeechSynthesis voice cues.
 */
export const STUDIO_VOICES = [
  { id: "sarah", name: "Sarah", subtitle: "Warm & Reassuring · US" },
  { id: "lily", name: "Lily", subtitle: "Soft & Velvety · UK" },
  { id: "alice", name: "Alice", subtitle: "Clear & Calm · UK" },
];

const SILENT_WAV = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

export class SoundCoach {
  constructor() {
    this.chimesOn = true;
    this.voiceOn = true; // Default ON for eyes-free mat/TV sessions
    this.musicOn = true; // Soft Pliability-style ambient pad music
    this.voiceId = "sarah";
    this.ctx = null;
    this._voice = null;
    this._queue = [];
    this._music = { running: false, master: null, timer: null, step: 0, nodes: [] };
    this._player = typeof Audio !== "undefined" ? new Audio() : null;
    if (this._player) {
      this._player.preload = "auto";
      this._player.addEventListener("ended", () => {
        if (this._queue.length) this._drainQueue();
        else this.duckMusic(false);
      });
    }
  }

  _ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Call synchronously inside a user tap/click so iOS Safari & AirPlay TV speakers play reliably. */
  unlock() {
    const ctx = this._ensureCtx();
    if (ctx) {
      try {
        const b = ctx.createBuffer(1, 1, 22050);
        const s = ctx.createBufferSource();
        s.buffer = b;
        s.connect(ctx.destination);
        s.start(0);
      } catch {}
    }
    if (this._player && !this._unlockedAudio) {
      try {
        this._player.src = SILENT_WAV;
        const p = this._player.play();
        if (p && p.then) p.then(() => { this._unlockedAudio = true; }).catch(() => {});
      } catch {}
    }
    this._pickVoice();
  }

  _pickVoice() {
    if (!("speechSynthesis" in window)) return null;
    if (this._voice) return this._voice;
    try {
      const list = window.speechSynthesis.getVoices() || [];
      const en = list.filter((v) => /^en/i.test(v.lang));
      this._voice =
        en.find((v) => /samantha|ava|allison|serena|karen|natural|enhanced/i.test(v.name)) ||
        en.find((v) => /google us english|google uk english/i.test(v.name)) ||
        en[0] || null;
    } catch {}
    return this._voice;
  }

  setVoice(voiceId) {
    if (STUDIO_VOICES.some((v) => v.id === voiceId)) this.voiceId = voiceId;
  }

  _drainQueue() {
    if (!this._queue.length || !this._player) return;
    const next = this._queue.shift();
    this._playUrl(next.url, next.fallbackText);
  }

  _playUrl(url, fallbackText) {
    if (!this._player) {
      if (fallbackText) this._speakFallback(fallbackText);
      return;
    }
    try {
      this._player.src = url;
      this._player.volume = 0.96;
      const p = this._player.play();
      if (p && p.catch) {
        p.catch(() => {
          if (fallbackText) this._speakFallback(fallbackText);
        });
      }
    } catch {
      if (fallbackText) this._speakFallback(fallbackText);
    }
  }

  /** Play one or more pre-generated ElevenLabs studio MP3 clips cleanly in sequence. */
  playVoiceClips(keys, fallbackText = "") {
    if (!this.voiceOn) return;
    const arr = Array.isArray(keys) ? keys.filter(Boolean) : [keys].filter(Boolean);
    if (!arr.length) return;
    this.stopSpeech();
    this.duckMusic(true);
    const vid = this.voiceId || "sarah";
    const items = arr.map((k, idx) => ({
      url: `./audio/${vid}/${k}.mp3`,
      fallbackText: idx === 0 ? fallbackText : "",
    }));
    const first = items.shift();
    this._queue = items;
    this._playUrl(first.url, first.fallbackText);
  }

  /** Soft Pliability-style generative ambient pad music (Fmaj9 -> Dm9 -> Bbmaj7 -> C6/9) with voice auto-ducking. */
  startMusic() {
    if (!this.musicOn) return;
    const ctx = this._ensureCtx();
    if (!ctx || this._music.running) return;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 2.4);
    const lpf = ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.setValueAtTime(540, ctx.currentTime);
    lpf.Q.setValueAtTime(0.6, ctx.currentTime);
    lpf.connect(master);
    master.connect(ctx.destination);

    this._music = { running: true, master, lpf, timer: null, step: 0, nodes: [] };
    const CHORDS = [
      [174.61, 220.00, 261.63, 329.63, 392.00], // Fmaj9
      [146.83, 220.00, 261.63, 329.63, 349.23], // Dm9
      [116.54, 174.61, 220.00, 293.66, 349.23], // Bbmaj7
      [130.81, 196.00, 220.00, 293.66, 329.63], // C6/9
    ];
    const playChord = () => {
      if (!this._music.running || !this.ctx) return;
      const now = this.ctx.currentTime;
      const chord = CHORDS[this._music.step % CHORDS.length];
      this._music.step++;
      const dur = 11.5;
      chord.forEach((freq, idx) => {
        for (const detune of [-4, 4]) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = idx === 0 ? "sine" : "triangle";
          osc.frequency.setValueAtTime(freq, now);
          osc.detune.setValueAtTime(detune, now);
          const peak = idx === 0 ? 0.22 : (idx < 3 ? 0.11 : 0.065);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(peak, now + 3.2);
          g.gain.setValueAtTime(peak * 0.9, now + dur - 3.6);
          g.gain.linearRampToValueAtTime(0.0001, now + dur);
          osc.connect(g);
          g.connect(this._music.lpf);
          osc.start(now);
          osc.stop(now + dur + 0.1);
        }
      });
      // Soft sparse felt-bell harmonic shimmer mid-chord
      const bellFreq = chord[chord.length - 1] * 2.0;
      const bOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bOsc.type = "sine";
      bOsc.frequency.setValueAtTime(bellFreq, now + 3.6);
      bGain.gain.setValueAtTime(0.0001, now + 3.6);
      bGain.gain.linearRampToValueAtTime(0.045, now + 3.72);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + 8.4);
      bOsc.connect(bGain);
      bGain.connect(this._music.lpf);
      bOsc.start(now + 3.6);
      bOsc.stop(now + 8.6);
    };
    playChord();
    this._music.timer = setInterval(playChord, 9400);
  }

  duckMusic(ducked) {
    if (!this._music.running || !this._music.master || !this.ctx) return;
    const now = this.ctx.currentTime;
    const target = ducked ? 0.032 : 0.11;
    try {
      this._music.master.gain.cancelScheduledValues(now);
      this._music.master.gain.setTargetAtTime(target, now, ducked ? 0.18 : 0.65);
    } catch {}
  }

  stopMusic() {
    if (!this._music.running) return;
    this._music.running = false;
    if (this._music.timer) { clearInterval(this._music.timer); this._music.timer = null; }
    if (this._music.master && this.ctx) {
      const m = this._music.master;
      const now = this.ctx.currentTime;
      try {
        m.gain.cancelScheduledValues(now);
        m.gain.setTargetAtTime(0.0001, now, 0.25);
        setTimeout(() => { try { m.disconnect(); } catch {} }, 1200);
      } catch {}
    }
    this._music.master = null;
  }

  /** Audition a specific studio female voice immediately (works even if voice toggle is off). */
  previewVoice(voiceId) {
    this.setVoice(voiceId);
    this.unlock();
    this.stopSpeech();
    this._playUrl(`./audio/${this.voiceId}/_preview.mp3`, "Take a slow breath in, and let your shoulders soften.");
  }

  playBell(freq = 261.63, duration = 2.8, gainPeak = 0.22) {
    if (!this.chimesOn) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const partials = [
      [1.0, 1.0, duration],
      [2.003, 0.34, duration * 0.72],
      [2.996, 0.14, duration * 0.48],
    ];
    for (const [mult, amp, dur] of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * mult, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(gainPeak * amp, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
  }

  chimeStart() { this.playBell(261.63, 3.0, 0.22); }
  chimeHalfway() { this.playBell(392.0, 2.2, 0.14); }
  chimeRelease() { this.playBell(220.0, 2.4, 0.15); }
  chimeTick() { this.playBell(523.25, 0.45, 0.07); }
  chimeSwitch() {
    this.playBell(293.66, 2.4, 0.18);
    setTimeout(() => this.playBell(392.0, 2.6, 0.17), 260);
  }
  chimeComplete() {
    this.playBell(261.63, 3.4, 0.18);
    setTimeout(() => this.playBell(329.63, 3.2, 0.16), 220);
    setTimeout(() => this.playBell(392.0, 3.6, 0.16), 460);
  }

  _speakFallback(text) {
    if (!this.voiceOn || !("speechSynthesis" in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = this._pickVoice();
      if (v) u.voice = v;
      u.rate = 0.86;
      u.pitch = 0.95;
      u.volume = 0.92;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  speak(text) {
    this._speakFallback(text);
  }

  stopSpeech() {
    this._queue = [];
    this.duckMusic(false);
    try {
      if (this._player && !this._player.paused) {
        this._player.pause();
        this._player.currentTime = 0;
      }
    } catch {}
    try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch {}
  }
}

/** Keeps mobile screen awake during 20-min AirPlay / HDMI TV sessions. */
export class WakeKeeper {
  constructor() {
    this.sentinel = null;
    this.wanted = false;
    document.addEventListener("visibilitychange", () => {
      if (this.wanted && document.visibilityState === "visible") this.acquire();
    });
  }
  async acquire() {
    this.wanted = true;
    try {
      if ("wakeLock" in navigator && !this.sentinel) {
        this.sentinel = await navigator.wakeLock.request("screen");
        this.sentinel.addEventListener("release", () => { this.sentinel = null; });
      }
    } catch {}
  }
  async release() {
    this.wanted = false;
    try {
      if (this.sentinel) { await this.sentinel.release(); this.sentinel = null; }
    } catch {}
  }
}

export const FOCUS_META = {
  full: { title: "Daily Mobility Flow", sub: "Full Body · Daily Session" },
  hips: { title: "Lower Body & Hips", sub: "Hips, Glutes & Hamstrings" },
  upper: { title: "Upper Body Open", sub: "Shoulders, Chest & Wrists" },
  spine: { title: "Spine & Back Relief", sub: "Thoracic, Lumbar & Twists" },
  recovery: { title: "Deep Recovery Flow", sub: "Calm Downregulation & Breath" },
};

const LEGACY_STATS_KEY = "pliability-stats-v1";
const LEGACY_PREFS_KEY = "pliability-prefs-v1";

function scopedKey(kind) {
  const ns = getAccountNamespace();
  return `pliability-${kind}-v2:${ns}`;
}

export function migrateLegacyProgressToAccount() {
  const ns = getAccountNamespace();
  if (!ns || ns === "guest") return;
  try {
    const sKey = scopedKey("stats");
    if (!localStorage.getItem(sKey)) {
      const legacy = localStorage.getItem(LEGACY_STATS_KEY);
      if (legacy) localStorage.setItem(sKey, legacy);
    }
    const pKey = scopedKey("prefs");
    if (!localStorage.getItem(pKey)) {
      const legacyP = localStorage.getItem(LEGACY_PREFS_KEY);
      if (legacyP) localStorage.setItem(pKey, legacyP);
    }
  } catch {}
}

export function loadPrefs() {
  const defaults = {
    intensity: "gentle",
    kneeFriendly: false,
    targetMinutes: 20,
    voiceOn: true,
    voiceId: "sarah",
    chimesOn: true,
    musicOn: true,
    theme: "dark",
  };
  try {
    const raw = JSON.parse(
      localStorage.getItem(scopedKey("prefs")) ||
      (getAccountNamespace() === "guest" ? localStorage.getItem(LEGACY_PREFS_KEY) : null) ||
      "null"
    );
    if (raw && typeof raw === "object") return { ...defaults, ...raw };
  } catch {}
  return defaults;
}

export function savePrefs(patch) {
  const next = { ...loadPrefs(), ...patch };
  try { localStorage.setItem(scopedKey("prefs"), JSON.stringify(next)); } catch {}
  return next;
}

export function loadStats() {
  try {
    const raw = JSON.parse(
      localStorage.getItem(scopedKey("stats")) ||
      (getAccountNamespace() === "guest" ? localStorage.getItem(LEGACY_STATS_KEY) : null) ||
      "null"
    );
    if (raw && typeof raw.sessions === "number") {
      if (!Array.isArray(raw.days)) raw.days = raw.lastDay ? [raw.lastDay] : [];
      if (!Array.isArray(raw.history)) raw.history = [];
      if (!Array.isArray(raw.completedPrograms)) raw.completedPrograms = [];
      return raw;
    }
  } catch {}
  return { sessions: 0, totalMin: 0, lastDay: null, streak: 0, days: [], history: [], completedPrograms: [] };
}

export function saveStatsDirect(st) {
  try { localStorage.setItem(scopedKey("stats"), JSON.stringify(st)); } catch {}
  return st;
}

export function getWeekProgress(st = loadStats()) {
  const now = new Date();
  const dow = (now.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const mon = new Date(now);
  mon.setDate(now.getDate() - dow);
  const doneSet = new Set(st.days || []);
  const labels = ["M", "T", "W", "T", "F", "S", "S"];
  const days = [];
  let completed = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const done = doneSet.has(iso);
    if (done) completed++;
    days.push({ label: labels[i], iso, done, isToday: i === dow });
  }
  return { days, completed };
}

export function recordSessionComplete(durationSec, meta = {}) {
  const st = loadStats();
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (st.lastDay === today) {
    // same day, keep streak
  } else if (st.lastDay === yesterday) {
    st.streak = (st.streak || 0) + 1;
  } else {
    st.streak = 1;
  }
  const mins = Math.max(1, Math.round(durationSec / 60));
  st.sessions += 1;
  st.totalMin += mins;
  st.lastDay = today;
  const days = new Set(st.days || []);
  days.add(today);
  st.days = [...days].slice(-21);
  st.history = [
    { date: today, title: meta.title || "Daily Mobility Flow", minutes: mins, poses: meta.poses || 6 },
    ...(st.history || []),
  ].slice(0, 20);
  if (meta.programId) {
    const cp = new Set(st.completedPrograms || []);
    cp.add(meta.programId);
    st.completedPrograms = [...cp];
  }
  try { localStorage.setItem(scopedKey("stats"), JSON.stringify(st)); } catch {}
  return st;
}
