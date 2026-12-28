import type {
  MovementCheckInEntry,
  MovementComfortState,
  MovementEquipmentOption,
  MovementExperienceLevel,
  MovementInterestTopic,
  SkinFeelingTag,
  SkinReactionTag,
} from '../types/models';
import { MOVEMENT_ACTIVITIES, type MovementActivity } from './movement';

export const SKIN_TAG_LABELS: Record<SkinFeelingTag, string> = {
  comfortable: 'Comfortable today',
  dryness: 'Dryness',
  'breakout-concern': 'Breakouts',
  irritation: 'Irritation',
  sensitivity: 'Sensitivity',
  discomfort: 'Discomfort',
  oiliness: 'Oiliness / shine',
  'dark-marks': 'Dark marks',
  'sun-exposure': 'Extra sun exposure',
};

export const ALL_SKIN_TAGS: SkinFeelingTag[] = [
  'comfortable',
  'dryness',
  'breakout-concern',
  'irritation',
  'sensitivity',
  'discomfort',
  'oiliness',
  'dark-marks',
  'sun-exposure',
];

export interface SkinEducationNote {
  title: string;
  generalGuidance: string;
  whenToSeekAdvice: string;
}

/**
 * Calm, general skin-care education mapped to self-reported comfort tags.
 * Never diagnoses from images, never scores appearance, never recommends harsh bleaching or squeezing.
 */
export const SKIN_TAG_EDUCATION: Record<SkinFeelingTag, SkinEducationNote> = {
  comfortable: {
    title: 'Comfortable skin',
    generalGuidance:
      'Keep basics simple: lukewarm water, a gentle fragrance-free cleanser as needed, a lightweight moisturizer, and broad-spectrum SPF 30+ outdoors.',
    whenToSeekAdvice: 'No extra steps needed — natural texture and pores are completely normal.',
  },
  dryness: {
    title: 'Dryness',
    generalGuidance:
      'Wash briefly with lukewarm (not hot) water, pat dry gently, and apply a simple fragrance-free moisturizer while skin is still slightly damp. Avoid harsh scrubs or strong alcohol toners.',
    whenToSeekAdvice:
      'Ask a GP, pediatrician, or dermatologist if dryness cracks, bleeds, itches constantly, or does not settle with gentle moisturizing.',
  },
  'breakout-concern': {
    title: 'Breakouts',
    generalGuidance:
      'Cleanse gently up to twice a day and after sweating using fingertips (never rough scrubs). Choose non-comedogenic moisturizer and SPF, change pillowcases regularly, and avoid picking or squeezing spots.',
    whenToSeekAdvice:
      'Consider talking with a GP, pediatrician, or dermatologist for persistent, painful, deep, widespread, or scarring breakouts before trying strong over-the-counter actives.',
  },
  irritation: {
    title: 'Irritation',
    generalGuidance:
      'Pause any new or strongly fragranced/exfoliating products and strip back to lukewarm water, gentle cleansing, and a plain soothing moisturizer. Give skin quiet time to calm down.',
    whenToSeekAdvice:
      'Speak with a qualified clinician if redness spreads, feels warm to the touch, blisters, oozes, or lasts more than a few days.',
  },
  sensitivity: {
    title: 'Sensitivity',
    generalGuidance:
      'Choose simple fragrance-free, dye-free basics and introduce only one new product at a time (patch-testing a small spot first if trying something new). Protect against harsh wind and strong sun.',
    whenToSeekAdvice:
      'If stinging or burning happens with even plain water or gentle moisturizers, check in with a healthcare professional or dermatologist.',
  },
  discomfort: {
    title: 'Discomfort',
    generalGuidance:
      'Avoid rubbing, scratching, peeling, or layering extra products over uncomfortable skin. A cool, clean damp cloth and minimal fragrance-free care can feel gentler while you monitor comfort.',
    whenToSeekAdvice:
      'Seek advice from a trusted adult, GP, pediatrician, or dermatologist right away for severe pain, swelling, fever, rash spreading quickly, or discomfort around the eyes.',
  },
  oiliness: {
    title: 'Oiliness / shine',
    generalGuidance:
      'Natural oil helps protect your skin barrier. Wash gently up to twice daily without stripping astringents (over-washing can actually worsen discomfort), and use a light oil-free or gel moisturizer.',
    whenToSeekAdvice:
      'Ask a clinician if oiliness comes with painful breakouts or flaky, irritated patches.',
  },
  'dark-marks': {
    title: 'Dark marks',
    generalGuidance:
      'Marks left behind after a spot or irritation often fade slowly over weeks to months. Daily gentle sun protection (SPF 30+, shade, hats) and avoiding picking help them settle naturally. Skip unprescribed bleaching or harsh peels.',
    whenToSeekAdvice:
      'Have a dermatologist or doctor check any spot that changes shape/color/border, bleeds, or causes worry — a camera cannot diagnose skin marks.',
  },
  'sun-exposure': {
    title: 'Extra sun exposure',
    generalGuidance:
      'Use broad-spectrum SPF 30+, shade, sunglasses, and breathable hats outdoors, and reapply sunscreen after swimming or sweating. Cool, gentle moisturizing feels soothing after time outside.',
    whenToSeekAdvice:
      'Seek medical help for severe sunburn with blistering, chills, nausea, fever, or dizziness.',
  },
};

export const SKIN_REACTION_LABELS: Record<SkinReactionTag, string> = {
  'none-noticed': 'No reactions noticed',
  'stinging-burning': 'Stinging or burning',
  'tightness-peeling': 'Tightness or peeling',
  'extra-redness': 'Extra redness after a product',
  itching: 'Itching',
  unsure: 'Not sure / new product',
};

export const ALL_SKIN_REACTIONS: SkinReactionTag[] = [
  'none-noticed',
  'stinging-burning',
  'tightness-peeling',
  'extra-redness',
  'itching',
  'unsure',
];

export interface IngredientEducationItem {
  id: string;
  name: string;
  purpose: string;
  caution: string;
  matchedFor: string;
}

export interface SkinAssistantPlan {
  ingredients: IngredientEducationItem[];
  gentleCareSteps: string[];
  professionalGuidance: string;
  hasProductReaction: boolean;
}

/**
 * Calm, general ingredient education tailored to selected skin concerns, current products, and reactions.
 * Deliberately excludes anti-aging treatments, appearance scoring, skin bleaching, and medical diagnoses.
 */
export function buildSkinAssistantEducation(input: {
  tags: SkinFeelingTag[];
  currentProducts?: string;
  reactions?: SkinReactionTag[];
}): SkinAssistantPlan {
  const tagSet = new Set(input.tags);
  const rxSet = new Set(input.reactions ?? []);
  const productsText = (input.currentProducts ?? '').toLowerCase();

  const hasProductReaction =
    rxSet.has('stinging-burning') ||
    rxSet.has('tightness-peeling') ||
    rxSet.has('extra-redness') ||
    rxSet.has('itching');

  const ingredients: IngredientEducationItem[] = [];

  if (tagSet.has('dryness') || rxSet.has('tightness-peeling') || hasProductReaction) {
    ingredients.push({
      id: 'ceramides-glycerin',
      name: 'Ceramides & Glycerin',
      purpose: 'Simple barrier-supporting moisturizers that attract and hold moisture gently.',
      caution: 'Generally well tolerated; choose fragrance-free formulas when skin feels reactive.',
      matchedFor: 'Dryness, tightness, or comfort support',
    });
  }

  if (
    tagSet.has('irritation') ||
    tagSet.has('sensitivity') ||
    tagSet.has('discomfort') ||
    hasProductReaction
  ) {
    ingredients.push({
      id: 'oatmeal-panthenol',
      name: 'Colloidal Oatmeal & Panthenol (Vitamin B5)',
      purpose: 'Soothing, plain comfort ingredients often used in gentle moisturizers for irritated skin.',
      caution: 'Pause anything that stings. Patch-test a small spot on the forearm/jawline before trying something new.',
      matchedFor: 'Irritation, sensitivity, or product reactions',
    });
  }

  if (tagSet.has('dark-marks') || tagSet.has('sun-exposure') || tagSet.size === 0) {
    ingredients.push({
      id: 'gentle-spf',
      name: 'Broad-Spectrum SPF 30+ (Mineral or Gentle UV Filters)',
      purpose: 'Helps protect skin comfort outdoors and keeps dark marks from deepening in sunlight.',
      caution: 'Zinc oxide or titanium dioxide mineral sunscreens often feel gentler if chemical filters sting.',
      matchedFor: 'Dark marks, sun exposure, & everyday comfort',
    });
  }

  if (tagSet.has('oiliness') || tagSet.has('breakout-concern') || tagSet.has('dark-marks')) {
    ingredients.push({
      id: 'niacinamide-gentle',
      name: 'Low-Strength Niacinamide (optional, gentle)',
      purpose: 'Water-soluble Vitamin B3 sometimes used to support the skin barrier and balanced oil feel.',
      caution: 'Strong percentages can irritate sensitive skin; introduce slowly or skip if you already notice redness or stinging.',
      matchedFor: 'Oiliness, breakouts, or dark marks',
    });
  }

  if (tagSet.has('breakout-concern') && !hasProductReaction) {
    ingredients.push({
      id: 'pharmacist-acne-options',
      name: 'Salicylic Acid / Benzoyl Peroxide (Ask First)',
      purpose: 'Common over-the-counter breakout ingredients — educational overview only, not a personal prescription.',
      caution: 'These can cause dryness, peeling, or redness (and benzoyl peroxide can bleach towels/clothes). Ask a pharmacist or dermatologist before adding them, especially alongside other actives.',
      matchedFor: 'Breakouts (only after professional guidance)',
    });
  }

  if (ingredients.length === 0) {
    ingredients.push({
      id: 'mild-cleanser',
      name: 'Mild Fragrance-Free Cleanser (Syndet)',
      purpose: 'Cleans gently with lukewarm water without stripping natural moisture.',
      caution: 'Skip rough scrubbing beads and harsh soaps that leave skin squeaky or tight.',
      matchedFor: 'Everyday gentle basics',
    });
  }

  const gentleCareSteps: string[] = [];
  if (hasProductReaction) {
    gentleCareSteps.push(
      'Pause any recently added, fragranced, exfoliating, or stinging product until skin feels calm again.',
    );
    gentleCareSteps.push(
      'Keep your routine minimal for a few days: lukewarm water, gentle plain cleanser, fragrance-free moisturizer, and shade/SPF outdoors.',
    );
  } else {
    gentleCareSteps.push(
      'Wash gently up to twice a day and after sweating using fingertips and lukewarm water — never scrub harshly.',
    );
    gentleCareSteps.push(
      'Use a plain, non-comedogenic moisturizer and broad-spectrum SPF 30+ outdoors.',
    );
  }
  if (/scrub|peel|acid|toner|strong|bleach/i.test(productsText)) {
    gentleCareSteps.push(
      'You mentioned a scrub, acid, toner, or stronger product — spacing those out or pausing them can reduce irritation. A pharmacist or dermatologist can help review your exact bottle labels.',
    );
  }
  gentleCareSteps.push(
    'Change only one product at a time so it is easy to tell what feels comfortable.',
  );

  const professionalGuidance = hasProductReaction
    ? 'Because you noticed a reaction (such as stinging, peeling, redness, or itching), a pharmacist can review your current product labels and suggest gentler options — and a GP, pediatrician, or dermatologist should help if symptoms persist, spread, swell, or feel painful.'
    : tagSet.has('breakout-concern') || tagSet.has('dark-marks') || tagSet.has('discomfort')
      ? 'A pharmacist can help compare gentle over-the-counter options safely, while a GP, pediatrician, or dermatologist is the best choice for persistent, painful, deep, or scarring breakouts, changing marks, or ongoing discomfort. Camera images cannot establish a medical diagnosis.'
      : 'If a skin concern persists, worsens, or bothers you, speak with a pharmacist, GP, pediatrician, or dermatologist. Camera images cannot establish a medical diagnosis.';

  return {
    ingredients,
    gentleCareSteps,
    professionalGuidance,
    hasProductReaction,
  };
}

export const CORE_MOVEMENT_LESSON_IDS = [
  'wall-push-ups',
  'chest-upper-back-stretch',
  'cat-cow-quadruped',
  'scapular-wall-glide',
] as const;

export const EXPERIENCE_LABELS: Record<MovementExperienceLevel, string> = {
  'brand-new': 'Brand new to movement',
  'gentle-beginner': 'Gentle beginner',
  returning: 'Returning after a break',
  'steady-beginner': 'Steady beginner',
};

export const EQUIPMENT_LABELS: Record<MovementEquipmentOption, string> = {
  none: 'No equipment',
  chair: 'Sturdy chair',
  wall: 'Clear wall space',
  mat: 'Floor mat / soft rug',
  cushion: 'Cushion / pillow',
};

export const COMFORT_LABELS: Record<MovementComfortState, string> = {
  'feeling-good': 'Feeling comfortable & ready',
  'stiff-tight': 'A bit stiff or tight from sitting',
  'low-energy': 'Low energy — keep it very light',
  'sore-or-uncomfortable': 'Sore, painful, or dizzy today',
  'prefer-seated': 'Prefer seated options only',
};

export const INTEREST_LABELS: Record<MovementInterestTopic, string> = {
  'neck-shoulders': 'Gentle neck & shoulders',
  'spine-mobility': 'Spine & upper-back mobility',
  balance: 'Balance & coordination',
  'light-strength': 'Beginner bodyweight strength',
  walking: 'Easy walking',
  'recovery-rest': 'Recovery, stretching & rest',
};

export interface MovementRecommendation {
  activity: MovementActivity;
  reason: string;
}

export interface MovementRecommendationResult {
  isRestRecommended: boolean;
  safetyNotice: string;
  recommendations: MovementRecommendation[];
}

function getRequiredEquipment(activity: MovementActivity): MovementEquipmentOption[] {
  const eq = activity.equipment.toLowerCase();
  if (activity.id === 'scapular-wall-glide' || activity.id === 'wall-push-ups') {
    return ['wall'];
  }
  if (
    activity.id === 'cat-cow-quadruped' ||
    activity.id === 'bird-dog-gentle' ||
    activity.id === 'scapular-incline-pushup'
  ) {
    return ['mat'];
  }
  if (activity.id === 'childs-pose-recovery') {
    return ['mat'];
  }
  if (activity.id === 'supported-sit-to-stand' || activity.id === 'cat-cow-seated' || activity.id === 'seated-10min-routine') {
    return ['chair'];
  }
  if (/chair/i.test(eq) && /optional/i.test(eq)) return [];
  if (/mat/i.test(eq) && /optional/i.test(eq)) return [];
  return [];
}

function matchesInterests(activity: MovementActivity, interests: MovementInterestTopic[]): boolean {
  if (interests.length === 0) return false;
  for (const topic of interests) {
    if (
      topic === 'neck-shoulders' &&
      (activity.category === 'neck-mobility' ||
        activity.category === 'shoulder-control' ||
        activity.category === 'scapular-pushups')
    ) {
      return true;
    }
    if (
      topic === 'spine-mobility' &&
      (activity.category === 'cat-cow' || activity.category === 'upper-back')
    ) {
      return true;
    }
    if (topic === 'balance' && activity.category === 'balance') return true;
    if (
      topic === 'light-strength' &&
      (activity.category === 'calisthenics' || activity.category === 'scapular-pushups')
    ) {
      return true;
    }
    if (topic === 'walking' && activity.id === 'comfortable-walk') return true;
    if (topic === 'recovery-rest' && activity.category === 'warmup-recovery') return true;
  }
  return false;
}

/**
 * Recommends safe, beginner-friendly activities strictly matched to user-selected
 * experience level, available equipment, comfort, and interests.
 * Never pushes exercise when sore/painful/dizzy and never prescribes body/face reshaping.
 */
export function recommendMovementActivities(
  checkIn: Pick<
    MovementCheckInEntry,
    'experienceLevel' | 'availableEquipment' | 'comfort' | 'interests'
  >,
  excludeIds: string[] = [],
): MovementRecommendationResult {
  const excluded = new Set(excludeIds);
  const restActivity = MOVEMENT_ACTIVITIES.find((a) => a.id === 'rest-recovery')!;
  const easyWalk = MOVEMENT_ACTIVITIES.find((a) => a.id === 'comfortable-walk')!;
  const seatedReset = MOVEMENT_ACTIVITIES.find((a) => a.id === 'seated-10min-routine')!;

  // Safety first: never push exercise when sore, painful, or dizzy
  if (checkIn.comfort === 'sore-or-uncomfortable') {
    return {
      isRestRecommended: true,
      safetyNotice:
        'Because you noted soreness, pain, or dizziness, Daily Path recommends pausing exercise and resting today. Never push through discomfort. If symptoms persist or include tingling, numbness, or faintness, speak with a trusted adult or qualified professional.',
      recommendations: [
        {
          activity: restActivity,
          reason: 'Recommended first — rest supports recovery and creates zero debt.',
        },
        {
          activity: seatedReset,
          reason: 'Optional only if completely pain-free: gentle seated breathing & unwinding.',
        },
      ],
    };
  }

  const equipSet = new Set<MovementEquipmentOption>(checkIn.availableEquipment);
  // Treat 'chair' and 'wall' politely: if user checked nothing or only 'none', strictly prefer zero-equipment items.
  const onlyNoEquip = equipSet.size === 0 || (equipSet.size === 1 && equipSet.has('none'));

  const allowSteady = checkIn.experienceLevel === 'steady-beginner' && checkIn.comfort === 'feeling-good';
  const gentleOnly =
    checkIn.experienceLevel === 'brand-new' || checkIn.comfort === 'low-energy';

  const baseCandidates = MOVEMENT_ACTIVITIES.filter((act) => {
    if (act.isRest) return false;
    if (checkIn.comfort === 'prefer-seated' && act.posture === 'standing') return false;
    if (gentleOnly && act.difficulty !== 'gentle') return false;
    if (!allowSteady && act.difficulty === 'steady') return false;

    const req = getRequiredEquipment(act);
    if (onlyNoEquip && req.length > 0) return false;
    if (!onlyNoEquip && req.some((item) => !equipSet.has(item))) return false;
    return true;
  });

  const nonExcluded = baseCandidates.filter((a) => !excluded.has(a.id));
  const pool =
    nonExcluded.length > 0
      ? nonExcluded
      : baseCandidates.length > 0
        ? baseCandidates
        : [seatedReset, easyWalk];

  const scored = pool.map((act) => {
    let score = 0;
    const reasons: string[] = [];

    if (matchesInterests(act, checkIn.interests)) {
      score += 4;
      reasons.push('matches your selected interest');
    }
    if (checkIn.comfort === 'stiff-tight' && ['neck-mobility', 'cat-cow', 'upper-back', 'shoulder-control'].includes(act.category)) {
      score += 3;
      reasons.push('gentle choice for stiffness from sitting');
    }
    if (checkIn.comfort === 'low-energy' && act.difficulty === 'gentle') {
      score += 2;
      reasons.push('low-effort gentle pace');
    }
    if (checkIn.comfort === 'prefer-seated' && act.posture === 'seated') {
      score += 3;
      reasons.push('fully seated option');
    }
    if (act.difficulty === 'gentle') score += 1;
    if (act.tutorial) score += 1;

    const req = getRequiredEquipment(act);
    if (req.length === 0) reasons.push('no equipment needed');
    else reasons.push(`uses ${req.join(' / ')}`);

    return {
      activity: act,
      score,
      reason: reasons.length > 0 ? `Chosen because it ${reasons.slice(0, 2).join(' and ')}.` : 'Beginner-friendly movement option.',
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 3).map(({ activity, reason }) => ({ activity, reason }));

  // Always keep rest visible as an equal optional choice
  top.push({
    activity: restActivity,
    reason: 'Always optional — taking a rest day counts equally with moving.',
  });

  return {
    isRestRecommended: false,
    safetyNotice:
      'Every suggestion below is optional, beginner-friendly, and designed for comfort — not reshaping your face or body. Stop right away for pain, dizziness, tingling, or numbness.',
    recommendations: top,
  };
}

export interface StorageDisclosureRow {
  area: string;
  storedLocally: string;
  sentToAi: string;
}

export const WELLNESS_STORAGE_DISCLOSURES: StorageDisclosureRow[] = [
  {
    area: 'Optional live camera preview',
    storedLocally: 'Nothing. Live video plays strictly in memory and stops when closed or leaving the page.',
    sentToAi: 'NEVER sent to any AI provider, server, or backup file.',
  },
  {
    area: 'Skin check-in notes & tags',
    storedLocally: 'Saved on this device in browser localStorage (daily-path:v1:skin).',
    sentToAi: 'Off by default. Only sent if you explicitly turn on “Opt in to sharing recent skin/comfort notes” in Settings.',
  },
  {
    area: 'Movement check-ins, logs & routines',
    storedLocally: 'Saved on this device in browser localStorage (daily-path:v1:movement).',
    sentToAi: 'Only minimal text activity summaries when remote AI + quest context sharing are enabled.',
  },
  {
    area: 'Quests, XP, study, 30-Day Journal & settings',
    storedLocally: 'Saved in separate versioned browser localStorage keys on this device.',
    sentToAi: 'Minimal planned/completed quest titles only if you turn on remote AI and quest context sharing.',
  },
  {
    area: 'Private journals & reflections',
    storedLocally: 'Saved on this device in browser localStorage (daily-path:v1:reflections).',
    sentToAi: 'Off by default. Requires explicit opt-in consent in Settings.',
  },
];
