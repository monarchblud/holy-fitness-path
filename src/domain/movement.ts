import type { PosturePreference } from '../types/models';

export type MovementCategory =
  | 'neck-mobility'
  | 'shoulder-control'
  | 'scapular-pushups'
  | 'cat-cow'
  | 'upper-back'
  | 'balance'
  | 'calisthenics'
  | 'warmup-recovery';

export type MovementDifficulty = 'gentle' | 'beginner' | 'steady';

export type ExerciseAnimationId =
  | 'neck-turns'
  | 'neck-tilt'
  | 'shoulder-blade-squeeze'
  | 'scapular-wall-glide'
  | 'scapular-knee-pushup'
  | 'cat-cow-quadruped'
  | 'cat-cow-seated'
  | 'thoracic-open'
  | 'upper-back-reach'
  | 'balance-shift'
  | 'march-coordination'
  | 'sit-to-stand'
  | 'wall-pressup'
  | 'bodyweight-squat'
  | 'calf-stretch'
  | 'easy-walk'
  | 'seated-reset'
  | 'rest-breathe'
  | 'bird-dog'
  | 'standing-t'
  | 'childs-pose';

export interface MovementTutorial {
  provider: 'nhs-brightcove' | 'youtube-nocookie' | 'external-guide';
  embedUrl?: string;
  sourceUrl: string;
  sourceOrg: string;
  title: string;
  captionsAvailable: boolean;
  verifiedDate: string;
  note: string;
}

export interface MovementActivity {
  id: string;
  title: string;
  category: MovementCategory;
  animationId: ExerciseAnimationId;
  purpose: string;
  difficulty: MovementDifficulty;
  posture: PosturePreference;
  space: 'small' | 'open' | 'outdoor';
  equipment: string;
  durationHint: string;
  recommendedPace: string;
  accessibilityNote: string;
  summary: string;
  startingPosition: string;
  finishingPosition: string;
  captions: [string, string, string, string];
  commonMistakes: string[];
  formCues: string[];
  easierAlternative: string;
  stopGuidance: string;
  tutorial?: MovementTutorial;
  isRest?: boolean;
}

export const MOVEMENT_CATEGORY_LABELS: Record<MovementCategory, string> = {
  'neck-mobility': 'Gentle Neck Mobility',
  'shoulder-control': 'Shoulder-Blade Control',
  'scapular-pushups': 'Scapular Push-Ups',
  'cat-cow': 'Cat-Cow Mobility',
  'upper-back': 'Upper-Back Mobility',
  balance: 'Balance & Coordination',
  calisthenics: 'Beginner Calisthenics',
  'warmup-recovery': 'Warm-Ups & Recovery',
};

const NHS_SF_PAGE =
  'https://www.nhs.uk/live-well/exercise/strength-and-flex-exercise-plan-how-to-videos/';
const NHS_BC_BASE =
  'https://players.brightcove.net/79855382001/EkC1XU82e_default/index.html?videoId=';
const DEFAULT_STOP =
  'Stop right away if you feel pain, dizziness, tingling, or numbness — rest and speak with a trusted adult or qualified professional.';

/**
 * Original beginner-friendly Exercise Library with 8 movement categories.
 * Educational themes inspired safely by public reels from @uncurled.app (Uncurled - Posture Training,
 * inspected read-only on 2026-12-28: DgFU1IzI2XX, Df9jTiiIsCM, DgP3CeDIQPH) alongside clinical NHS & ACE guides.
 * Safety adaptations: high-rep hanging neck curls (100/day) and "fix posture in 30 days" guarantees are
 * deliberately excluded in favor of calm low-rep mobility, easier wall/chair variations, and rest days.
 * Zero copied video footage, zero autoplay, zero height/facial/posture guarantees.
 */
export const MOVEMENT_ACTIVITIES: MovementActivity[] = [
  // === 1. Gentle Neck Mobility ===
  {
    id: 'gentle-neck-turns',
    title: 'Slow neck turns (side to side)',
    category: 'neck-mobility',
    animationId: 'neck-turns',
    purpose: 'Ease light stiffness from looking down at books or screens with calm, tiny turns.',
    difficulty: 'gentle',
    posture: 'either',
    space: 'small',
    equipment: 'None (chair optional)',
    durationHint: '3–5 calm turns per side',
    recommendedPace: 'Low-rep, unhurried — 3 to 5 slow breaths each way (never forced high reps).',
    accessibilityNote: 'Perform comfortably seated against a sturdy chair back.',
    summary: 'Slow, small-range horizontal turns stopping well before any pull or discomfort.',
    startingPosition: 'Sit or stand comfortably tall with shoulders relaxed down and gaze straight ahead.',
    finishingPosition: 'Return smoothly to center with chin level and jaw relaxed.',
    captions: [
      'Start centered with shoulders soft and chin level.',
      'Exhale and turn your head slowly to the right within comfort.',
      'Glide back through center, keeping your jaw and eyes relaxed.',
      'Turn gently to the left, then settle back at center.',
    ],
    commonMistakes: [
      'Forcing the head past a comfortable range or bouncing at the end.',
      'Shrugging shoulders up toward your ears while turning.',
      'Doing fast or very high-repetition sets that fatigue the neck.',
    ],
    formCues: [
      'Move as if tracing a slow horizontal line with your nose.',
      'Breathe naturally — never hold your breath.',
      'Stop early if you feel pulling, clicking with pain, or dizziness.',
    ],
    easierAlternative: 'Turn only a few degrees side to side, or rest your head lightly against a chair headrest and take 3 quiet breaths.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'external-guide',
      sourceUrl: 'https://www.nhs.uk/live-well/exercise/flexibility-exercises/',
      sourceOrg: 'NHS Flexibility Exercises',
      title: 'NHS guide: Neck rotation & flexibility basics',
      captionsAvailable: false,
      verifiedDate: '2026-12-28',
      note: 'Verified official NHS written guide for gentle neck rotation.',
    },
  },
  {
    id: 'gentle-neck-tilt',
    title: 'Gentle ear-to-shoulder tilt',
    category: 'neck-mobility',
    animationId: 'neck-tilt',
    purpose: 'Notice and soften light tension along the sides of the neck and upper shoulders.',
    difficulty: 'gentle',
    posture: 'seated',
    space: 'small',
    equipment: 'Sturdy chair optional',
    durationHint: '2–3 soft holds per side',
    recommendedPace: 'Hold softly for 2 calm breaths (5–10 seconds), 2–3 times max — no pulling with hands.',
    accessibilityNote: 'Seated with feet supported on the floor.',
    summary: 'Unforced side tilt keeping both shoulders heavy and calm.',
    startingPosition: 'Sit upright, hands resting comfortably on your thighs, eyes facing forward.',
    finishingPosition: 'Lift head gently back to upright center without rushing.',
    captions: [
      'Sit tall with both hands resting softly on your lap.',
      'Let one ear drift slightly toward your shoulder — no pulling.',
      'Breathe gently while keeping the opposite shoulder relaxed.',
      'Lift back to center smoothly before trying the other side.',
    ],
    commonMistakes: [
      'Pulling the head down forcefully with a hand.',
      'Raising the shoulder to meet the ear.',
      'Repeating rapidly or aiming for huge numbers like 100 reps.',
    ],
    formCues: [
      'Keep your face pointing forward while tilting.',
      'Mild stretch only — zero pinching or sharpness.',
      'Pause immediately if tingling travels into the arm or hand.',
    ],
    easierAlternative: 'Simply lower both shoulders away from your ears while sitting quietly for 3 slow breaths.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'external-guide',
      sourceUrl: 'https://www.nhs.uk/conditions/neck-pain-and-stiff-neck/',
      sourceOrg: 'NHS Health A–Z',
      title: 'NHS guide: Neck pain and stiff neck self-care',
      captionsAvailable: false,
      verifiedDate: '2026-12-28',
      note: 'Verified official NHS guidance including when to seek clinical advice.',
    },
  },

  // === 2. Shoulder-Blade Control ===
  {
    id: 'shoulder-blade-squeeze',
    title: 'Shoulder-blade squeeze (scapular setting)',
    category: 'shoulder-control',
    animationId: 'shoulder-blade-squeeze',
    purpose: 'Build awareness of how the shoulder blades glide gently back and relax forward.',
    difficulty: 'gentle',
    posture: 'either',
    space: 'small',
    equipment: 'None (chair optional)',
    durationHint: '4–6 calm reps',
    recommendedPace: 'Hold softly for 3–5 seconds per squeeze, 4–6 reps with relaxed pauses.',
    accessibilityNote: 'Easy seated at a desk or standing comfortably.',
    summary: 'Teaches relaxed shoulder-blade control without arching the lower back or shrugging.',
    startingPosition: 'Sit or stand relaxed with arms resting gently by your sides.',
    finishingPosition: 'Release shoulder blades fully back to neutral comfort.',
    captions: [
      'Rest arms loosely at your sides with shoulders level.',
      'Gently glide both shoulder blades slightly back and toward each other.',
      'Keep your neck long and ribs relaxed — pause softly for 3 seconds.',
      'Release slowly back to neutral and rest your upper shoulders.',
    ],
    commonMistakes: [
      'Shrugging the shoulders upward instead of gliding back gently.',
      'Pushing the belly and ribs far forward (arching the lower back).',
      'Squeezing at maximum tension until muscles cramp.',
    ],
    formCues: [
      'Aim for gentle 40–50% effort — smooth and steady.',
      'Imagine slipping your shoulder blades slightly down toward back pockets.',
      'Let the breath stay quiet and unforced.',
    ],
    easierAlternative: 'Do 3 slow backward shoulder rolls seated with hands in your lap.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'external-guide',
      sourceUrl: 'https://www.acefitness.org/resources/everyone/exercise-library/249/prone-scapular-shoulder-stabilization-series-i-y-t-w-o-formation/',
      sourceOrg: 'ACE Fitness Exercise Library',
      title: 'ACE guide: Scapular & shoulder stabilization basics',
      captionsAvailable: false,
      verifiedDate: '2026-12-28',
      note: 'Verified official ACE educational reference on shoulder-blade control.',
    },
  },
  {
    id: 'standing-t-raise',
    title: 'Gentle standing T-raise (shoulder-blade awareness)',
    category: 'shoulder-control',
    animationId: 'standing-t',
    purpose: 'Explore light upper-back and rear-shoulder control with arms opening to a relaxed T — inspired by @uncurled.app public reel Df9jTiiIsCM at safe low reps.',
    difficulty: 'gentle',
    posture: 'either',
    space: 'small',
    equipment: 'None (no weights needed)',
    durationHint: '4–6 calm reps',
    recommendedPace: '4 to 6 slow glides with soft elbows — zero weights and zero high-rep fatigue.',
    accessibilityNote: 'Perform comfortably seated on a chair or bench.',
    summary: 'Arms float softly out to shoulder height (a gentle T) as shoulder blades draw lightly toward each other.',
    startingPosition: 'Stand or sit tall with relaxed arms resting lightly down by your sides.',
    finishingPosition: 'Lower arms smoothly back down and pause between reps.',
    captions: [
      'Start comfortably tall with arms loose at your sides.',
      'Lift both arms slowly out to the sides to about chest height (relaxed T).',
      'Draw shoulder blades lightly together without shrugging up.',
      'Lower calmly back down and let shoulders soften.',
    ],
    commonMistakes: [
      'Shrugging shoulders up toward your ears.',
      'Swinging arms quickly or aiming for extreme 100-rep sets.',
    ],
    formCues: [
      'Keep elbows gently soft and neck completely relaxed.',
      'Stop well before shoulder pinching.',
    ],
    easierAlternative: 'Bend elbows to 90° and open forearms gently outward (small W shape) instead of straight arms.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'external-guide',
      sourceUrl: 'https://www.acefitness.org/resources/everyone/exercise-library/249/prone-scapular-shoulder-stabilization-series-i-y-t-w-o-formation/',
      sourceOrg: 'ACE Fitness Exercise Library',
      title: 'ACE guide: I-Y-T-W-O scapular stabilization series',
      captionsAvailable: false,
      verifiedDate: '2026-12-28',
      note: 'Verified official ACE reference covering gentle T-raise mechanics.',
    },
  },

  // === 3. Scapular Push-Ups (with easier variations) ===
  {
    id: 'scapular-wall-glide',
    title: 'Wall scapular push-up (easiest variation)',
    category: 'scapular-pushups',
    animationId: 'scapular-wall-glide',
    purpose: 'Learn scapular protraction & retraction smoothly with light wall support.',
    difficulty: 'gentle',
    posture: 'standing',
    space: 'small',
    equipment: 'Clear sturdy wall',
    durationHint: '5–8 slow glides',
    recommendedPace: '5–8 slow controlled glides with elbows straight (never locked stiff).',
    accessibilityNote: 'Standing close to a wall keeps wrist and shoulder load very light.',
    summary: 'Straight-arm wall push variation isolating how the shoulder blades slide around the ribcage.',
    startingPosition: 'Stand facing a wall with palms flat at chest height, arms gently straight.',
    finishingPosition: 'Press wall lightly away so upper back widens, then return to neutral.',
    captions: [
      'Place palms flat on the wall at chest height, arms softly straight.',
      'Let your chest drift slightly toward the wall as blades draw together.',
      'Keep elbows straight — avoid bending into a full push-up.',
      'Gently press the wall away so shoulder blades glide wide across your back.',
    ],
    commonMistakes: [
      'Bending elbows instead of letting only the shoulder blades move.',
      'Dropping the head forward like pecking toward the wall.',
      'Standing too far back before wrist comfort is ready.',
    ],
    formCues: [
      'Think of sliding shoulder blades apart and together on your ribs.',
      'Keep neck relaxed in line with your spine.',
      'Rest wrists immediately if they feel tight or sore.',
    ],
    easierAlternative: 'Stand even closer to the wall and make the glide tiny, or practice seated shoulder-blade squeezes instead.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'nhs-brightcove',
      embedUrl: `${NHS_BC_BASE}1763919379001`,
      sourceUrl: NHS_SF_PAGE,
      sourceOrg: 'NHS Strength and Flex',
      title: 'NHS reference: Standing press-up wall setup',
      captionsAvailable: true,
      verifiedDate: '2026-12-21',
      note: 'Shows safe standing wall hand setup; keep arms straight for scapular glides.',
    },
  },
  {
    id: 'scapular-incline-pushup',
    title: 'Knee or elevated scapular push-up',
    category: 'scapular-pushups',
    animationId: 'scapular-knee-pushup',
    purpose: 'Progress gently from wall scapular glides once the motion feels clear and steady.',
    difficulty: 'beginner',
    posture: 'either',
    space: 'small',
    equipment: 'Sturdy counter, table edge, or folded mat',
    durationHint: '4–6 calm reps',
    recommendedPace: '4–6 slow repetitions only when comfortable — optional step, never required.',
    accessibilityNote: 'Cushion knees with a folded towel or stay on the wall variation anytime.',
    summary: 'Tabletop (hands-and-knees) or high-counter version of the scapular push-up.',
    startingPosition: 'Hands directly under shoulders, knees under hips (or hands on a firm counter), back neutral.',
    finishingPosition: 'Upper back softly lifted/broadened with relaxed neck and steady breathing.',
    captions: [
      'Set hands under shoulders on a sturdy surface or mat.',
      'Let your chest settle gently down between straight arms.',
      'Avoid sagging your lower back or straining your neck.',
      'Press softly into the floor to widen your upper back, then pause.',
    ],
    commonMistakes: [
      'Collapsing the lower back while dropping the chest.',
      'Letting elbows flare out and bend on each rep.',
      'Rushing through reps when shoulders feel tired.',
    ],
    formCues: [
      'Keep your gaze softly toward the floor between your thumbs.',
      'Move only a couple of centimeters with steady control.',
      'Learn progression with a knowledgeable adult or coach if unsure.',
    ],
    easierAlternative: 'Return to the Wall scapular push-up variation whenever wrists or shoulders prefer lighter support.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'external-guide',
      sourceUrl: 'https://www.acefitness.org/resources/everyone/exercise-library/249/prone-scapular-shoulder-stabilization-series-i-y-t-w-o-formation/',
      sourceOrg: 'ACE Fitness Exercise Library',
      title: 'ACE guide: Scapular stabilization basics',
      captionsAvailable: false,
      verifiedDate: '2026-12-28',
      note: 'Educational reference for scapular mechanics (no invented video ID).',
    },
  },

  // === 4. Cat-Cow Mobility ===
  {
    id: 'cat-cow-quadruped',
    title: 'Cat-cow mobility (hands & knees)',
    category: 'cat-cow',
    animationId: 'cat-cow-quadruped',
    purpose: 'Move the spine smoothly through gentle rounding and slight arching with calm breaths.',
    difficulty: 'gentle',
    posture: 'either',
    space: 'small',
    equipment: 'Soft rug, mat, or towel under knees',
    durationHint: '4–6 slow breaths',
    recommendedPace: '4 to 6 slow cycles paired with easy breathing — stay inside a pain-free range.',
    accessibilityNote: 'Prefer a chair? Use Seated cat-cow right beside this card.',
    summary: 'Slow alternating flexion and extension on all fours to ease stiffness gently.',
    startingPosition: 'Start on hands and knees with wrists under shoulders, knees under hips, spine neutral.',
    finishingPosition: 'Return smoothly to a relaxed neutral tabletop position.',
    captions: [
      'Set up on hands and knees with spine neutral and neck long.',
      'Exhale (Cat): round your back gently upward and let head relax down.',
      'Inhale (Cow): soften your belly down slightly and open your chest forward.',
      'Pause comfortably, then settle back to a quiet neutral spine.',
    ],
    commonMistakes: [
      'Cranking the head sharply up toward the ceiling in Cow pose.',
      'Pushing deeply into lower-back pinch instead of small smooth waves.',
      'Holding the breath or rushing the transitions.',
    ],
    formCues: [
      'Move smoothly segment by segment like a slow wave.',
      'Pad knees with a folded blanket or towel for comfort.',
      'Keep movement small if your back or wrists feel sensitive.',
    ],
    easierAlternative: 'Switch to Seated cat-cow in a sturdy chair — zero knee or wrist pressure.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'external-guide',
      sourceUrl: 'https://www.acefitness.org/resources/everyone/exercise-library/15/cat-cow/',
      sourceOrg: 'ACE Fitness Exercise Library',
      title: 'ACE guide: Cat-Cow mobility',
      captionsAvailable: false,
      verifiedDate: '2026-12-28',
      note: 'Verified official ACE beginner mobility page (written & illustrated reference).',
    },
  },
  {
    id: 'cat-cow-seated',
    title: 'Seated cat-cow (chair variation)',
    category: 'cat-cow',
    animationId: 'cat-cow-seated',
    purpose: 'Enjoy gentle spinal rounding and opening right from a chair during study breaks.',
    difficulty: 'gentle',
    posture: 'seated',
    space: 'small',
    equipment: 'Sturdy chair',
    durationHint: '4–6 slow breaths',
    recommendedPace: '4 to 6 unhurried breaths seated — stop anytime if your back feels tired.',
    accessibilityNote: 'No kneeling, no wrist weight, ideal for desks or low-energy days.',
    summary: 'Accessible seated alternative to traditional hands-and-knees cat-cow.',
    startingPosition: 'Sit comfortably toward the middle of a sturdy chair with feet flat and hands resting on knees.',
    finishingPosition: 'Stack upright gently with shoulders relaxed and easy breath.',
    captions: [
      'Sit tall with feet flat and hands resting softly on your knees.',
      'Exhale: round your upper back softly and tuck chin lightly toward chest.',
      'Inhale: glide chest slightly forward and lift gaze level (not straining up).',
      'Return smoothly to relaxed upright sitting.',
    ],
    commonMistakes: [
      'Rolling too far forward off the chair edge.',
      'Tilting the head abruptly backward during the chest-open phase.',
    ],
    formCues: [
      'Slide hands gently along thighs as you move.',
      'Focus on smooth breathing rather than deep range.',
    ],
    easierAlternative: 'Make the motion just a tiny chest lift and soft exhale seated against the chair back.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'external-guide',
      sourceUrl: 'https://www.nhs.uk/live-well/exercise/sitting-exercises/',
      sourceOrg: 'NHS Sitting Exercises',
      title: 'NHS guide: Gentle seated mobility exercises',
      captionsAvailable: false,
      verifiedDate: '2026-12-28',
      note: 'Verified official NHS sitting mobility guidance.',
    },
  },

  // === 5. Upper-Back Mobility ===
  {
    id: 'chest-upper-back-stretch',
    title: 'Chest & shoulder opening stretch',
    category: 'upper-back',
    animationId: 'thoracic-open',
    purpose: 'Open the front of the shoulders and upper chest gently after reading or laptop work.',
    difficulty: 'gentle',
    posture: 'either',
    space: 'small',
    equipment: 'None (chair optional)',
    durationHint: '2–3 easy holds',
    recommendedPace: 'Hold softly for 2–3 relaxed breaths per stretch (no bouncing).',
    accessibilityNote: 'Works effortlessly seated or standing.',
    summary: 'Mild chest-opening stretch verified on the official NHS Strength and Flex plan.',
    startingPosition: 'Stand or sit tall with relaxed shoulders and arms loosely by your sides.',
    finishingPosition: 'Bring arms calmly back to rest and soften shoulders down.',
    captions: [
      'Sit or stand comfortably tall with shoulders relaxed.',
      'Draw elbows and palms gently behind you to open the chest.',
      'Keep your chin level and breathe smoothly into your ribs.',
      'Release arms softly forward and relax.',
    ],
    commonMistakes: [
      'Flaring ribs forward instead of gently opening the upper chest.',
      'Pulling arms far behind into shoulder discomfort.',
    ],
    formCues: [
      'Stop as soon as you feel a mild, pleasant stretch.',
      'Keep breathing unforced throughout.',
    ],
    easierAlternative: 'Place fingertips lightly on shoulders and draw 3 slow backward circles.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'nhs-brightcove',
      embedUrl: `${NHS_BC_BASE}1763467661001`,
      sourceUrl: NHS_SF_PAGE,
      sourceOrg: 'NHS Strength and Flex',
      title: 'Video: NHS Strength and flexibility — chest stretch',
      captionsAvailable: true,
      verifiedDate: '2026-12-21',
      note: 'Official NHS video verified on nhs.uk (no autoplay).',
    },
  },
  {
    id: 'upper-back-stretch',
    title: 'Upper-back widening stretch',
    category: 'upper-back',
    animationId: 'upper-back-reach',
    purpose: 'Soften mild tightness between the shoulder blades after desk study or writing.',
    difficulty: 'gentle',
    posture: 'either',
    space: 'small',
    equipment: 'None',
    durationHint: '2–3 calm breaths',
    recommendedPace: '2–3 slow gentle holds (10–15 seconds each).',
    accessibilityNote: 'Comfortable seated or standing with zero floor work.',
    summary: 'Official NHS upper-back stretch widening gently across the shoulder blades.',
    startingPosition: 'Stand or sit comfortably with arms resting lightly in front.',
    finishingPosition: 'Lower arms smoothly and rest shoulders down.',
    captions: [
      'Rest hands gently in front at chest height.',
      'Reach palms softly forward to feel your upper back widen.',
      'Keep shoulders down away from your ears and breathe calmly.',
      'Draw hands back softly and relax.',
    ],
    commonMistakes: [
      'Holding breath tightly while reaching forward.',
      'Hunching shoulders up around the neck.',
    ],
    formCues: [
      'Imagine gentle space opening between your shoulder blades.',
      'Mild sensation only — never sharp pulling.',
    ],
    easierAlternative: 'Give yourself a loose gentle hug across your shoulders and breathe softly.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'nhs-brightcove',
      embedUrl: `${NHS_BC_BASE}1763945821001`,
      sourceUrl: NHS_SF_PAGE,
      sourceOrg: 'NHS Strength and Flex',
      title: 'Video: NHS Strength and flexibility — upper back stretch',
      captionsAvailable: true,
      verifiedDate: '2026-12-21',
      note: 'Official NHS mobility clip verified on nhs.uk (no autoplay).',
    },
  },

  // === 6. Balance & Coordination ===
  {
    id: 'gentle-warm-up',
    title: 'Easy rhythm march & coordination',
    category: 'balance',
    animationId: 'march-coordination',
    purpose: 'Practice relaxed opposite arm-and-leg rhythm while warming up joints.',
    difficulty: 'gentle',
    posture: 'either',
    space: 'small',
    equipment: 'None (chair nearby optional)',
    durationHint: '2–5 minutes',
    recommendedPace: 'Unhurried easy pace where talking still feels completely comfortable.',
    accessibilityNote: 'Can be performed fully seated with alternating heel lifts.',
    summary: 'Gentle marching coordination from the official NHS Strength and Flex warm-up.',
    startingPosition: 'Stand tall near a sturdy surface (or sit upright in a chair) with arms loose.',
    finishingPosition: 'Slow feet down to stillness and take one relaxed breath.',
    captions: [
      'Start comfortably tall with eyes forward and arms relaxed.',
      'Lift one knee gently while the opposite hand swings forward.',
      'Switch sides smoothly in a calm, unhurried rhythm.',
      'Slow gently to rest whenever you feel warmed up.',
    ],
    commonMistakes: [
      'Pounding heels hard or marching too fast.',
      'Stiffening shoulders instead of letting arms swing lightly.',
    ],
    formCues: [
      'Keep breathing light and steady.',
      'Pause anytime if tired or unsteady.',
    ],
    easierAlternative: 'Sit comfortably in a chair and alternate gently lifting one heel at a time.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'nhs-brightcove',
      embedUrl: `${NHS_BC_BASE}1763945815001`,
      sourceUrl: NHS_SF_PAGE,
      sourceOrg: 'NHS Strength and Flex',
      title: 'Video: NHS Strength and flexibility — warm-up',
      captionsAvailable: true,
      verifiedDate: '2026-12-21',
      note: 'Official NHS warm-up tutorial verified on nhs.uk (no autoplay).',
    },
  },
  {
    id: 'nhs-balance-class',
    title: 'Supported balance & weight shift',
    category: 'balance',
    animationId: 'balance-shift',
    purpose: 'Explore steady standing balance safely beside a sturdy chair or counter.',
    difficulty: 'beginner',
    posture: 'standing',
    space: 'small',
    equipment: 'Sturdy chair or counter to hold',
    durationHint: '3–8 minutes (stop anytime)',
    recommendedPace: 'Gentle 5–10 second supported holds — always keep support within reach.',
    accessibilityNote: 'Rest one or both fingertips on a stable surface throughout.',
    summary: 'Balance cues paired with verified physiotherapy video guidance from an NHS Trust.',
    startingPosition: 'Stand comfortably beside a sturdy chair back with fingertips resting lightly for support.',
    finishingPosition: 'Return both feet flat on the floor with steady weight across both legs.',
    captions: [
      'Stand beside a sturdy chair with one hand ready for support.',
      'Shift weight gently onto your left foot while keeping hips level.',
      'Let the right heel hover slightly — hold calmly only if steady.',
      'Set both feet flat again, then rest or try the other side.',
    ],
    commonMistakes: [
      'Standing far away from support when trying a new balance pose.',
      'Holding your breath or locking the standing knee stiff.',
    ],
    formCues: [
      'Keep gaze softly fixed on a steady spot ahead.',
      'Step down immediately if you feel wobbly or dizzy.',
    ],
    easierAlternative: 'Keep toes resting gently on the floor (kickstand stance) while holding a counter.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'youtube-nocookie',
      embedUrl: 'https://www.youtube-nocookie.com/embed/Hx9vAAoERCQ?cc_load_policy=1&rel=0',
      sourceUrl: 'https://www.youtube.com/watch?v=Hx9vAAoERCQ',
      sourceOrg: 'Leicestershire Partnership NHS Trust',
      title: 'Balance Class — MSK Physiotherapy Loughborough Hospital',
      captionsAvailable: true,
      verifiedDate: '2026-12-21',
      note: 'Verified via YouTube oEmbed from Leicestershire Partnership NHS Trust (no autoplay).',
    },
  },
  {
    id: 'bird-dog-gentle',
    title: 'Gentle bird-dog (opposite arm & leg reach)',
    category: 'balance',
    animationId: 'bird-dog',
    purpose: 'Practice calm balance, trunk steadiness, and cross-body coordination — safely adapted from @uncurled.app public reel Df9jTiiIsCM.',
    difficulty: 'beginner',
    posture: 'either',
    space: 'small',
    equipment: 'Folded towel or soft mat under knees',
    durationHint: '3–4 slow holds per side',
    recommendedPace: '3–4 unhurried holds (2–3 calm breaths each) — prioritize balance over range.',
    accessibilityNote: 'Cushion knees generously, or slide one foot along the floor without lifting.',
    summary: 'Slow opposite arm-and-leg glide from hands and knees while keeping the back quiet.',
    startingPosition: 'Start comfortably on hands and knees, wrists under shoulders, knees under hips.',
    finishingPosition: 'Bring hand and knee softly back beneath you before switching sides.',
    captions: [
      'Begin on hands and knees with a relaxed neutral spine.',
      'Slide one hand forward and the opposite foot softly back along the mat.',
      'Lift only an inch or two if steady — keep hips level and neck long.',
      'Set both down quietly and pause before switching sides.',
    ],
    commonMistakes: [
      'Kicking the back leg high and arching the lower back.',
      'Looking sharply upward instead of softly at the floor.',
    ],
    formCues: [
      'Think of reaching long rather than lifting high.',
      'Stop if wrists, knees, or back feel uncomfortable.',
    ],
    easierAlternative: 'Lift only ONE arm at a time (keeping both knees down), or stay seated and reach opposite hand toward knee gently.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'external-guide',
      sourceUrl: 'https://www.nhs.uk/live-well/exercise/balance-exercises/',
      sourceOrg: 'NHS Balance Exercises',
      title: 'NHS guide: Balance exercises & stability basics',
      captionsAvailable: false,
      verifiedDate: '2026-12-28',
      note: 'Verified official NHS balance reference.',
    },
  },

  // === 7. Comfortable Beginner Calisthenics ===
  {
    id: 'supported-sit-to-stand',
    title: 'Supported sit-to-stands',
    category: 'calisthenics',
    animationId: 'sit-to-stand',
    purpose: 'Practice smooth standing up and controlled sitting down using a sturdy chair.',
    difficulty: 'beginner',
    posture: 'standing',
    space: 'small',
    equipment: 'Sturdy chair (armrests helpful)',
    durationHint: '3–6 calm reps',
    recommendedPace: '3–6 controlled reps at a relaxed pace — stop before strain.',
    accessibilityNote: 'Use armrests or add a firmer cushion if a taller seat feels better.',
    summary: 'Foundational everyday lower-body movement from the official NHS Strength and Flex plan.',
    startingPosition: 'Sit comfortably near the middle of a sturdy chair, feet flat hip-width apart.',
    finishingPosition: 'Lower hips softly back onto the chair with full control.',
    captions: [
      'Plant feet flat and lean your chest slightly forward.',
      'Press steadily through both feet to rise up smoothly.',
      'Stand comfortably tall without locking your knees.',
      'Reach hips gently back and sit down softly.',
    ],
    commonMistakes: [
      'Plopping quickly back onto the chair instead of lowering softly.',
      'Holding breath during the stand-up phase.',
    ],
    formCues: [
      'Use hands lightly on armrests whenever helpful.',
      'Learn technique with a knowledgeable adult or coach if new.',
    ],
    easierAlternative: 'Practice just 1–2 slow assisted reps with hands on armrests, followed by rest.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'nhs-brightcove',
      embedUrl: `${NHS_BC_BASE}1763916272001`,
      sourceUrl: NHS_SF_PAGE,
      sourceOrg: 'NHS Strength and Flex',
      title: 'Video: NHS Strength and flexibility — sit to stand',
      captionsAvailable: true,
      verifiedDate: '2026-12-21',
      note: 'Official NHS video verified on nhs.uk (no autoplay).',
    },
  },
  {
    id: 'wall-push-ups',
    title: 'Standing wall press-up',
    category: 'calisthenics',
    animationId: 'wall-pressup',
    purpose: 'Practice beginner upper-body pushing mechanics safely against a sturdy wall.',
    difficulty: 'beginner',
    posture: 'standing',
    space: 'small',
    equipment: 'Clear sturdy wall',
    durationHint: '4–8 comfortable reps',
    recommendedPace: '4–8 slow smooth reps — step closer anytime to keep effort light.',
    accessibilityNote: 'Zero floor pressure; effort scales cleanly with distance from the wall.',
    summary: 'Official NHS standing press-up demonstration for gentle calisthenics learning.',
    startingPosition: 'Stand facing a wall roughly arm’s length away, palms flat at chest height.',
    finishingPosition: 'Press calmly back to starting upright stance.',
    captions: [
      'Place palms flat on the wall at chest height, shoulder-width apart.',
      'Bend elbows gently back as your chest moves softly toward the wall.',
      'Keep your body in a comfortable straight line without sagging.',
      'Press steadily away from the wall and exhale smoothly.',
    ],
    commonMistakes: [
      'Placing hands way above shoulder height.',
      'Letting lower back sag toward the wall.',
    ],
    formCues: [
      'Stand closer to the wall for gentler effort.',
      'Stop immediately if wrists or shoulders pinch.',
    ],
    easierAlternative: 'Take a half-step closer to the wall and bend elbows just a short distance.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'nhs-brightcove',
      embedUrl: `${NHS_BC_BASE}1763919379001`,
      sourceUrl: 'https://www.youtube.com/watch?v=NL8IRKjLPf0',
      sourceOrg: 'NHS Strength and Flex',
      title: 'Video: NHS Strength and flexibility — standing press-up',
      captionsAvailable: true,
      verifiedDate: '2026-12-21',
      note: 'Official NHS video verified on nhs.uk (also on NHS YouTube channel).',
    },
  },
  {
    id: 'beginner-squat',
    title: 'Beginner bodyweight squat (optional)',
    category: 'calisthenics',
    animationId: 'bodyweight-squat',
    purpose: 'Learn controlled hip-and-knee bending mechanics with a sturdy chair behind for confidence.',
    difficulty: 'steady',
    posture: 'standing',
    space: 'small',
    equipment: 'None (chair behind optional)',
    durationHint: '3–6 easy reps',
    recommendedPace: '3–6 calm shallow squats only if knees feel happy.',
    accessibilityNote: 'Place a sturdy chair behind you, or use Supported sit-to-stands instead.',
    summary: 'Optional beginner squat guide — prioritize comfortable form over depth.',
    startingPosition: 'Stand tall with feet slightly wider than hips and chest relaxed.',
    finishingPosition: 'Return upright smoothly with knees comfortable.',
    captions: [
      'Stand balanced with feet slightly wider than hips.',
      'Send hips gently back as if sitting toward a chair.',
      'Lower only to a depth that feels steady and pain-free.',
      'Press calmly through flat feet to stand tall again.',
    ],
    commonMistakes: [
      'Dropping too deep before knees feel ready.',
      'Letting heels pop up off the floor.',
    ],
    formCues: [
      'Keep knees gently tracking in line with your toes.',
      'Ask a trusted adult or qualified coach to check form if helpful.',
    ],
    easierAlternative: 'Use the Supported sit-to-stands card instead with hands on armrests.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'nhs-brightcove',
      embedUrl: `${NHS_BC_BASE}1763919389001`,
      sourceUrl: NHS_SF_PAGE,
      sourceOrg: 'NHS Strength and Flex',
      title: 'Video: NHS Strength and flexibility — squat',
      captionsAvailable: true,
      verifiedDate: '2026-12-21',
      note: 'Official NHS squat tutorial verified on nhs.uk (no autoplay).',
    },
  },

  // === 8. Warm-Ups & Recovery ===
  {
    id: 'seated-10min-routine',
    title: 'Seated gentle mobility & reset',
    category: 'warmup-recovery',
    animationId: 'seated-reset',
    purpose: 'Easy chair-based warm-up or study-break reset for wrists, ankles, and upper body.',
    difficulty: 'gentle',
    posture: 'seated',
    space: 'small',
    equipment: 'Sturdy chair without wheels',
    durationHint: '2–10 minutes (stop anytime)',
    recommendedPace: 'Gentle, low-effort motion — stop anytime you feel refreshed or tired.',
    accessibilityNote: 'Ideal for seated breaks, small rooms, or days when standing feels tiring.',
    summary: 'Pairs an original wrist/ankle animation with the verified West Suffolk NHS seated video.',
    startingPosition: 'Sit comfortably upright with feet resting on the floor.',
    finishingPosition: 'Rest hands gently in your lap and breathe softly.',
    captions: [
      'Settle upright on a sturdy chair with feet flat.',
      'Slowly circle your wrists a few times each way.',
      'Point and flex one ankle gently, then switch sides.',
      'Relax hands down and take a calm unhurried breath.',
    ],
    commonMistakes: [
      'Forcing stiff joints quickly instead of gentle circles.',
      'Using a rolling office chair that can slide.',
    ],
    formCues: [
      'Use a non-slip sturdy chair whenever possible.',
      'Skip any segment that feels uncomfortable.',
    ],
    easierAlternative: 'Do just 3 slow wrist circles and rest your eyes away from screens.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'youtube-nocookie',
      embedUrl: 'https://www.youtube-nocookie.com/embed/vbXJGR4zd4o?cc_load_policy=1&rel=0',
      sourceUrl: 'https://www.youtube.com/watch?v=vbXJGR4zd4o',
      sourceOrg: 'West Suffolk NHS Foundation Trust',
      title: '10 minute seated exercise',
      captionsAvailable: true,
      verifiedDate: '2026-12-21',
      note: 'Verified via YouTube oEmbed from West Suffolk NHS Foundation Trust (no autoplay).',
    },
  },
  {
    id: 'calf-stretch',
    title: 'Supported calf stretch',
    category: 'warmup-recovery',
    animationId: 'calf-stretch',
    purpose: 'Cool down gently after walking or standing using wall support.',
    difficulty: 'gentle',
    posture: 'standing',
    space: 'small',
    equipment: 'Clear sturdy wall',
    durationHint: '2–3 easy holds per side',
    recommendedPace: 'Hold softly for 2–3 easy breaths — never bounce.',
    accessibilityNote: 'Seated ankle flexes offer a zero-standing option.',
    summary: 'Official NHS supported wall calf stretch keeping intensity mild and calm.',
    startingPosition: 'Hands lightly on a wall, one foot stepped softly back with heel comfortable.',
    finishingPosition: 'Step back together slowly and shake legs gently loose.',
    captions: [
      'Place palms comfortably on a wall at chest height.',
      'Step one foot softly back with heel aiming gently toward the floor.',
      'Bend the front knee slightly until you notice a mild stretch.',
      'Breathe calmly, then switch legs gently.',
    ],
    commonMistakes: [
      'Bouncing into the stretch aggressively.',
      'Pushing into sharp ankle or calf pain.',
    ],
    formCues: [
      'Keep back foot pointing softly forward.',
      'Mild, pleasant stretch only.',
    ],
    easierAlternative: 'Stay seated and slowly flex your toes toward your shins.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'nhs-brightcove',
      embedUrl: `${NHS_BC_BASE}1763467667001`,
      sourceUrl: NHS_SF_PAGE,
      sourceOrg: 'NHS Strength and Flex',
      title: 'Video: NHS Strength and flexibility — calf stretch',
      captionsAvailable: true,
      verifiedDate: '2026-12-21',
      note: 'Official NHS calf stretch video verified on nhs.uk (no autoplay).',
    },
  },
  {
    id: 'comfortable-walk',
    title: 'Comfortable easy walk',
    category: 'warmup-recovery',
    animationId: 'easy-walk',
    purpose: 'Enjoy unhurried fresh air or indoor pacing at an effortless conversational rhythm.',
    difficulty: 'gentle',
    posture: 'standing',
    space: 'outdoor',
    equipment: 'None (comfortable shoes)',
    durationHint: '5–20 minutes, easy pace',
    recommendedPace: 'Easy conversational pace — even 3 minutes counts.',
    accessibilityNote: 'Hallway walking, balcony loops, or seated arm swings all count.',
    summary: 'Gentle recovery or warm-up walk without speed targets or strict quotas.',
    startingPosition: 'Stand comfortably relaxed with soft shoulders.',
    finishingPosition: 'Ease gradually back to stillness and sip water if comfortable.',
    captions: [
      'Begin slowly with soft shoulders and easy breathing.',
      'Let arms swing naturally opposite each step.',
      'Keep a pace where speaking full sentences feels easy.',
      'Turn back or rest anytime you feel ready.',
    ],
    commonMistakes: [
      'Pushing speed uphill until gasping.',
      'Treating walking as punishment or a rigid chore.',
    ],
    formCues: [
      'Short calm walks count just as much as long ones.',
      'Wear comfortable footwear on even surfaces.',
    ],
    easierAlternative: 'Walk indoors for 2 minutes or sit comfortably by an open window.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'external-guide',
      sourceUrl: 'https://www.nhs.uk/live-well/exercise/walking-for-health/',
      sourceOrg: 'NHS Live Well',
      title: 'NHS guide: Walking for health (written guide)',
      captionsAvailable: false,
      verifiedDate: '2026-12-28',
      note: 'Verified official NHS written guide — no video ID invented.',
    },
  },
  {
    id: 'childs-pose-recovery',
    title: 'Child’s pose gentle recovery',
    category: 'warmup-recovery',
    animationId: 'childs-pose',
    purpose: 'Unwind the upper back, shoulders, and mind peacefully — safely adapted from @uncurled.app public reel DgP3CeDIQPH.',
    difficulty: 'gentle',
    posture: 'either',
    space: 'small',
    equipment: 'Mat, rug, or pillow/chair option',
    durationHint: '3–6 relaxed breaths',
    recommendedPace: 'Hold softly for 3–6 slow breaths — stop anytime if knees or hips feel tight.',
    accessibilityNote: 'Place a pillow under hips or rest forearms forward on a desk/chair instead of kneeling.',
    summary: 'Calm resting pose allowing the back and shoulders to soften comfortably.',
    startingPosition: 'Kneel softly on a mat (or sit on a sturdy chair facing a table) with knees comfortably wide.',
    finishingPosition: 'Walk hands gently back up and rest upright quietly.',
    captions: [
      'Sit hips softly back toward heels (or hinge slightly forward onto a desk).',
      'Let arms rest long in front or stack palms under your forehead.',
      'Breathe slowly into the sides of your ribs without forcing.',
      'Walk hands smoothly back up and sit quietly for a breath.',
    ],
    commonMistakes: [
      'Forcing hips all the way down into knee discomfort.',
      'Dropping head lower than feels comfortable if dizzy.',
    ],
    formCues: [
      'Place a folded blanket under knees or behind them for comfort.',
      'Come up slowly so you do not feel lightheaded.',
    ],
    easierAlternative: 'Seated desk rest: sit in a chair, fold arms on a desk, and rest your forehead lightly for 3 calm breaths.',
    stopGuidance: DEFAULT_STOP,
    tutorial: {
      provider: 'external-guide',
      sourceUrl: 'https://www.nhs.uk/live-well/exercise/flexibility-exercises/',
      sourceOrg: 'NHS Flexibility Exercises',
      title: 'NHS guide: Gentle flexibility & recovery',
      captionsAvailable: false,
      verifiedDate: '2026-12-28',
      note: 'Verified official NHS flexibility guide.',
    },
  },
  {
    id: 'rest-recovery',
    title: 'Rest & recovery day',
    category: 'warmup-recovery',
    animationId: 'rest-breathe',
    purpose: 'Honor rest so your body and mind recharge without guilt or compensating sessions.',
    difficulty: 'gentle',
    posture: 'either',
    space: 'small',
    equipment: 'A cozy spot',
    durationHint: 'As much as you need',
    recommendedPace: 'Zero reps required — rest counts equally with every exercise card.',
    accessibilityNote: 'Available on any day, especially if sore, tired, or busy.',
    summary: 'Rest is a core part of sustainable learning and never creates debt.',
    startingPosition: 'Find a comfortable seated or lying position.',
    finishingPosition: 'Return to your day whenever you feel ready.',
    captions: [
      'Sit or lie down comfortably and let your shoulders drop.',
      'Breathe in softly without forcing a deep gasp.',
      'Exhale gently and let your jaw and hands loosen.',
      'Notice that resting today creates zero debt for tomorrow.',
    ],
    commonMistakes: [
      'Thinking rest days require extra compensating workouts later.',
      'Exercising through soreness, pain, or exhaustion.',
    ],
    formCues: [
      'Hydrate comfortably and step away from screens briefly.',
      'Speak with a trusted adult or clinician if soreness lingers.',
    ],
    easierAlternative: 'Simply take five quiet minutes without any activity at all.',
    stopGuidance: DEFAULT_STOP,
    isRest: true,
  },
];

export interface MovementFilterOptions {
  search?: string;
  posture?: PosturePreference;
  category?: MovementCategory | 'all';
  onlyBookmarked?: boolean;
  bookmarkedIds?: string[];
  noEquipmentOnly?: boolean;
}

export function filterMovementActivities(
  activities: MovementActivity[],
  options: PosturePreference | MovementFilterOptions,
): MovementActivity[] {
  const opts: MovementFilterOptions =
    typeof options === 'string' ? { posture: options } : options;
  const search = (opts.search ?? '').trim().toLowerCase();
  const posture = opts.posture ?? 'either';
  const category = opts.category ?? 'all';
  const bookmarks = new Set(opts.bookmarkedIds ?? []);

  return activities.filter((item) => {
    if (opts.onlyBookmarked && !bookmarks.has(item.id)) return false;
    if (category !== 'all' && item.category !== category) return false;
    if (posture !== 'either' && !item.isRest && item.posture !== 'either' && item.posture !== posture) {
      return false;
    }
    if (opts.noEquipmentOnly && !item.isRest && !/none/i.test(item.equipment)) return false;
    if (search) {
      const hay = `${item.title} ${item.purpose} ${item.summary} ${item.category} ${item.equipment} ${MOVEMENT_CATEGORY_LABELS[item.category]}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });
}

/**
 * Picks a gentle suggested tutorial for a given day-of-year/day-of-month so Rose
 * can answer "Show me today's tutorial" cleanly without ever prescribing painful routines.
 */
export function getSuggestedTutorialForDay(dayNumber: number): MovementActivity {
  const nonRest = MOVEMENT_ACTIVITIES.filter((a) => !a.isRest);
  return nonRest[Math.abs(dayNumber - 1) % nonRest.length] ?? MOVEMENT_ACTIVITIES[0];
}
