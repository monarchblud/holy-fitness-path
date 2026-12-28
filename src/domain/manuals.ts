import type { ManualsState, QuestCategory } from '../types/models';

export interface ManualChapter {
  index: number;
  title: string;
  loreNote: string;
  practicalGuidance: string[];
  reflectionPrompt: string;
}

export interface ManualDefinition {
  id: string;
  title: string;
  subtitle: string;
  category: 'study' | 'reflection' | 'rest' | 'focus' | 'movement' | 'nourishment';
  coverGradient: string;
  emblem: 'scroll' | 'moon' | 'cloud' | 'compass' | 'leaf' | 'flame';
  shortDescription: string;
  loreFraming: string;
  chapters: ManualChapter[];
  optionalQuest: {
    title: string;
    category: QuestCategory;
    description: string;
    durationMinutes: number;
    isRestOption?: boolean;
  };
}

/**
 * Original murim-inspired fictional manuals written for Daily Path.
 * Strictly separates fictional story flavor from gentle, age-appropriate real-world advice.
 * No weapon training, combat instruction, extreme body transformation, or supernatural claims.
 */
export const MURIM_MANUALS: ManualDefinition[] = [
  {
    id: 'study-scholars-manual',
    title: "The Study Scholar's Manual",
    subtitle: 'Quiet Pavilion Volume I',
    category: 'study',
    coverGradient: 'linear-gradient(145deg, #1b2845 0%, #312e6b 60%, #4b3d6d 100%)',
    emblem: 'scroll',
    shortDescription:
      'Small, repeatable ways to understand one idea at a time without cramming or burnout.',
    loreFraming:
      'Fictional lore: In the Quiet Pavilion archive, apprentices learn to copy one single page cleanly rather than rushing through a hundred scrolls before dusk.',
    chapters: [
      {
        index: 0,
        title: 'One concept beats a mountain of notes',
        loreNote: 'Legend says the first ink-stone was only large enough for a single clear sentence.',
        practicalGuidance: [
          'Pick one small idea from today’s class notes and explain it in plain words as if telling a friend.',
          'When stuck, write down the exact question to ask a teacher or classmate next time.',
          'Short, focused check-ins are usually easier to sustain than long marathon sessions.',
        ],
        reflectionPrompt: 'What is one tiny concept worth understanding gently today?',
      },
      {
        index: 1,
        title: 'Practice a few questions kindly',
        loreNote: 'Scholars treat every crossed-out draft as a lantern pointing toward the clearer path.',
        practicalGuidance: [
          'Try two or three practice problems, then review the reasoning slowly without harsh self-criticism.',
          'Group similar ideas together when organizing notes before tests.',
        ],
        reflectionPrompt: 'Which mistake taught you something useful recently?',
      },
      {
        index: 2,
        title: 'Closing the scroll on time',
        loreNote: 'Even the pavilion lamps are dimmed once twilight settles over the ridge.',
        practicalGuidance: [
          'Set a clear stopping point so studying does not sprawl into late-night exhaustion.',
          'Leave a single bookmark note telling tomorrow-you where to start gently.',
        ],
        reflectionPrompt: 'When is a comfortable time to wrap up studying today?',
      },
    ],
    optionalQuest: {
      title: 'Read one chapter of the Scholar’s Manual & review one concept',
      category: 'reading',
      description: 'Read quietly or summarize a single study idea in your own words.',
      durationMinutes: 15,
    },
  },
  {
    id: 'reflection-journal',
    title: 'The Reflection Journal',
    subtitle: 'Lantern Lake Volume II',
    category: 'reflection',
    coverGradient: 'linear-gradient(145deg, #1d263b 0%, #3d2c5e 55%, #204b4a 100%)',
    emblem: 'moon',
    shortDescription:
      'Optional secular or personally meaningful pauses for values, gratitude, and clarity.',
    loreFraming:
      'Fictional lore: Beside Lantern Lake, travelers pause to watch ripples settle — not to erase the breeze, simply to see clearly.',
    chapters: [
      {
        index: 0,
        title: 'Noticing without judging',
        loreNote: 'The lake records the sky faithfully without scoring the clouds.',
        practicalGuidance: [
          'Naming one simple mood word — tired, curious, steady, unsettled — is plenty. Leaving it blank is fine too.',
          'Eyes-open grounding (noticing 3 sights and the floor beneath your feet) is a calm alternative to closing your eyes.',
        ],
        reflectionPrompt: 'What ordinary moment from today deserves a quiet nod?',
      },
      {
        index: 1,
        title: 'Values as a gentle compass',
        loreNote: 'Maps change with seasons, yet travelers still choose whether to walk with kindness and patience.',
        practicalGuidance: [
          'Consider one quality you care about — honesty, curiosity, rest, or kindness — rather than chasing perfection.',
          'Prayer or traditions you personally choose are welcome here, and secular reflection works equally well.',
        ],
        reflectionPrompt: 'What feels genuinely meaningful to you this week?',
      },
    ],
    optionalQuest: {
      title: 'Quiet reflection or gratitude pause',
      category: 'reflection',
      description: 'Optional 5-minute pause using secular or personally meaningful wording.',
      durationMinutes: 5,
      isRestOption: true,
    },
  },
  {
    id: 'rest-recovery-guide',
    title: 'The Rest & Recovery Guide',
    subtitle: 'Cloud Step Volume III',
    category: 'rest',
    coverGradient: 'linear-gradient(145deg, #17272e 0%, #244747 60%, #42536b 100%)',
    emblem: 'cloud',
    shortDescription:
      'Why pausing, sleep, water, and unhurried days belong at the center of sustainable growth.',
    loreFraming:
      'Fictional lore: Cloud Step wanderers remind newcomers that no mountain bridge stands without quiet gaps between its stones.',
    chapters: [
      {
        index: 0,
        title: 'Rest creates zero debt',
        loreNote: 'The valley fog never asks permission before resting on the cedar branches.',
        practicalGuidance: [
          'A rest day does not erase learning, habits, or progress you already made.',
          'Regular breaks, sleep, and satisfying meals help your mind retain what you study.',
        ],
        reflectionPrompt: 'What small sign tells you it is time to pause?',
      },
      {
        index: 1,
        title: 'Unmeasured leisure counts',
        loreNote: 'Old travelers carried bamboo flutes alongside notebooks so the journey stayed worth taking.',
        practicalGuidance: [
          'Reading manhwa, listening to music, playing games, or simply sitting quietly are valid even when nothing else is done.',
          'You never need to earn enjoyment through extra studying or exercise.',
        ],
        reflectionPrompt: 'What enjoyable hobby could you protect this week?',
      },
    ],
    optionalQuest: {
      title: 'Honor a rest & hydration pause',
      category: 'self-care',
      description: 'Drink some water, step away from screens, and let your mind rest.',
      durationMinutes: 10,
      isRestOption: true,
    },
  },
  {
    id: 'calm-focus-handbook',
    title: 'The Calm Focus Handbook',
    subtitle: 'Amber Compass Volume IV',
    category: 'focus',
    coverGradient: 'linear-gradient(145deg, #211e35 0%, #463258 55%, #665132 100%)',
    emblem: 'compass',
    shortDescription:
      'Kind focus rhythms with adjustable timers, gentle stops, and single-task calm.',
    loreFraming:
      'Fictional lore: Craftspeople in the Amber Workshop tune one lantern wick at a time so the room stays bright without smoke.',
    chapters: [
      {
        index: 0,
        title: 'Starting small lowers resistance',
        loreNote: 'A ten-step trail is crossed more often than a cliff promised in a single leap.',
        practicalGuidance: [
          'Choose a comfortable timer length (10–25 minutes) and allow yourself to finish early if needed.',
          'Confirm a session only when you actually feel it happened — clocks are helpers, not judges.',
        ],
        reflectionPrompt: 'What single small task deserves your attention next?',
      },
      {
        index: 1,
        title: 'Rescheduling without guilt',
        loreNote: 'When wind bends a bamboo stalk, it springs back tomorrow instead of snapping.',
        practicalGuidance: [
          'If a day gets crowded, pick one priority and move the rest gently to another date.',
          'Notice when you work best (morning, afternoon, or evening) and let your schedule adapt.',
        ],
        reflectionPrompt: 'Could one task move to a lighter day this week?',
      },
    ],
    optionalQuest: {
      title: 'One gentle single-task session',
      category: 'learning',
      description: 'Use the Focus Timer or work quietly for a short span, then pause.',
      durationMinutes: 15,
    },
  },
  {
    id: 'gentle-wayfarer-steps',
    title: "The Gentle Wayfarer's Steps",
    subtitle: 'Jade Ridge Volume V',
    category: 'movement',
    coverGradient: 'linear-gradient(145deg, #132524 0%, #1f4842 58%, #34375a 100%)',
    emblem: 'leaf',
    shortDescription:
      'Comfortable everyday movement — seated, standing, walking, or resting — guided by ease.',
    loreFraming:
      'Fictional lore: Wayfarers of Jade Ridge measure a journey by how steady they feel at sunset, never by speed or strain.',
    chapters: [
      {
        index: 0,
        title: 'Comfort before intensity',
        loreNote: 'Even a short stroll down the stone path keeps the traveler familiar with the air.',
        practicalGuidance: [
          'Choose walking, seated rolls, supported sit-to-stands, or wall push-ups at an easy pace.',
          'Learn new movement form from a knowledgeable adult or qualified coach if you can.',
          'Stop right away if you feel pain, dizziness, faintness, or unusual breathlessness and tell a trusted adult or seek medical advice.',
        ],
        reflectionPrompt: 'What comfortable movement — or rest — fits your energy today?',
      },
    ],
    optionalQuest: {
      title: 'Gentle walk or seated mobility pause',
      category: 'movement',
      description: 'Easy, pain-free movement — or switch to a rest option anytime.',
      durationMinutes: 10,
    },
  },
  {
    id: 'hearth-harvest-scroll',
    title: 'The Hearth & Harvest Scroll',
    subtitle: 'Warm Kitchen Volume VI',
    category: 'nourishment',
    coverGradient: 'linear-gradient(145deg, #272033 0%, #4b3949 55%, #6a5233 100%)',
    emblem: 'flame',
    shortDescription:
      'Egg-free vegetarian variety, plant-based swaps, and steady meals without counting or scoring.',
    loreFraming:
      'Fictional lore: The mountain hearth stays warm because cooks stock lentils, grains, greens, and seasonal fruit — simple food shared regularly.',
    chapters: [
      {
        index: 0,
        title: 'Regular, satisfying variety',
        loreNote: 'No recipe on the ridge measures worth in numbers — warmth and nourishment come first.',
        practicalGuidance: [
          'Include familiar egg-free staples such as dal with rice, chickpea wraps, tofu stir-fries, beans, greens, grains, and fruit.',
          'Pair plant iron foods (lentils, chickpeas, spinach) with vitamin C (lemon, orange, tomato, bell pepper).',
          'Check fortified plant milks/cereals for calcium, vitamin B12, and vitamin D — and talk with a doctor or dietitian for personal needs during growth.',
        ],
        reflectionPrompt: 'What comforting egg-free meal sounds genuinely good today?',
      },
    ],
    optionalQuest: {
      title: 'Enjoy a regular, unhurried meal or snack',
      category: 'self-care',
      description: 'Step away from books long enough to enjoy an egg-free meal calmly.',
      durationMinutes: 20,
      isRestOption: true,
    },
  },
];

export const MANUAL_CATEGORY_LABELS: Record<ManualDefinition['category'], string> = {
  study: 'Study',
  reflection: 'Reflection',
  rest: 'Rest',
  focus: 'Focus',
  movement: 'Movement',
  nourishment: 'Nourishment',
};

export function createDefaultManualsState(): ManualsState {
  return { entries: {} };
}
