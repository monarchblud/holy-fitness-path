export type ResourceTopic = 'skin' | 'nutrition' | 'movement' | 'reflection';

export interface CuratedResource {
  id: string;
  topic: ResourceTopic;
  organization: string;
  title: string;
  url: string;
  dateChecked: string;
  verificationStatus: 'verified' | 'unverified';
  savedOfflineSummary: string;
  keyTakeaways: string[];
}

/**
 * Curated general-education resources checked via HTTP GET on 2026-12-21.
 * No personal data, images, or notes are ever sent to these sites.
 * Online information cannot confirm an individual diagnosis.
 */
export const CURATED_RESOURCES: CuratedResource[] = [
  {
    id: 'aad-acne-tips',
    topic: 'skin',
    organization: 'American Academy of Dermatology (AAD)',
    title: 'Acne: Tips for managing',
    url: 'https://www.aad.org/public/diseases/acne/skin-care/tips',
    dateChecked: '2026-12-21',
    verificationStatus: 'verified',
    savedOfflineSummary:
      'A gentle routine works better than harsh scrubbing. Wash with a mild cleanser using fingertips, avoid picking or squeezing spots, choose gentle oil-free moisturizers and sunscreen, and give skin care time.',
    keyTakeaways: [
      'Wash gently up to twice a day and after sweating — skip abrasive scrubs.',
      'Hands off breakouts to avoid extra irritation and scarring.',
      'See a dermatologist for persistent, deep, painful, or scarring acne.',
    ],
  },
  {
    id: 'aad-skincare-guide',
    topic: 'skin',
    organization: 'American Academy of Dermatology (AAD)',
    title: 'A dermatologist’s guide to skincare from growing up to glowing up',
    url: 'https://www.aad.org/news/dermatologist-guide-skincare',
    dateChecked: '2026-12-21',
    verificationStatus: 'verified',
    savedOfflineSummary:
      'Simple basics — gentle cleanser, moisturizer, and broad-spectrum SPF 30+ sun protection — cover what most young skin needs without complicated multi-step trends.',
    keyTakeaways: [
      'Skip harsh peels, fragranced trends, and strong adult anti-aging actives unless advised by a clinician.',
      'Keep routines simple and comfortable.',
      'Natural pores and skin texture are normal.',
    ],
  },
  {
    id: 'hc-trendy-skincare',
    topic: 'skin',
    organization: 'HealthyChildren.org (American Academy of Pediatrics)',
    title: 'Viral Skin Care Trends for Tweens and Teens & What Young Skin Really Needs',
    url: 'https://www.healthychildren.org/English/ages-stages/teen/Pages/trendy-skin-care-for-tweens-and-teens-is-it-safe.aspx',
    dateChecked: '2026-12-21',
    verificationStatus: 'verified',
    savedOfflineSummary:
      'Social media routines often promote products that irritate younger skin. Most people do well with a mild cleanser, simple moisturizer, and sunscreen.',
    keyTakeaways: [
      'Younger skin can be more sensitive to layered active ingredients.',
      'Marketing claims of "poreless" or "flawless" skin are unrealistic.',
    ],
  },
  {
    id: 'hc-food-acne',
    topic: 'skin',
    organization: 'HealthyChildren.org (American Academy of Pediatrics)',
    title: 'Food and Adolescent Acne',
    url: 'https://www.healthychildren.org/English/ages-stages/teen/nutrition/Pages/Food-and-Adolescent-Acne.aspx',
    dateChecked: '2026-12-21',
    verificationStatus: 'verified',
    savedOfflineSummary:
      'Everyday meals rarely explain breakouts on their own; hormonal shifts and normal oil production play a larger role. Ask a doctor or dermatologist if you have questions.',
    keyTakeaways: [
      'Do not restrict foods out of fear or perfectionism.',
      'Consult a pediatrician or dermatologist for ongoing skin concerns.',
    ],
  },
  {
    id: 'nhs-acne',
    topic: 'skin',
    organization: 'NHS',
    title: 'Acne',
    url: 'https://www.nhs.uk/conditions/acne/',
    dateChecked: '2026-12-21',
    verificationStatus: 'verified',
    savedOfflineSummary:
      'NHS overview covering gentle cleansing, non-comedogenic products, patience with routines, and when to speak with a GP or pharmacist — especially if acne feels painful, scarring, or distressing.',
    keyTakeaways: [
      'Do not squeeze spots or wash too often.',
      'Speak with a GP or healthcare professional if breakouts affect how you feel or leave scars.',
    ],
  },
  {
    id: 'nhs-vegetarian',
    topic: 'nutrition',
    organization: 'NHS',
    title: 'The vegetarian diet',
    url: 'https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/the-vegetarian-diet/',
    dateChecked: '2026-12-21',
    verificationStatus: 'verified',
    savedOfflineSummary:
      'Guidance on varied vegetarian eating with beans, lentils, chickpeas, tofu, grains, vegetables, fruit, and attention to iron, vitamin B12, calcium, and vitamin D.',
    keyTakeaways: [
      'Combine varied plant proteins with fruits and vegetables every day.',
      'Pair iron-rich lentils or greens with vitamin C foods.',
    ],
  },
  {
    id: 'nhs-vegan',
    topic: 'nutrition',
    organization: 'NHS',
    title: 'The vegan diet',
    url: 'https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/the-vegan-diet/',
    dateChecked: '2026-12-21',
    verificationStatus: 'verified',
    savedOfflineSummary:
      'Helpful guidance for fully plant-based meals, including calcium-fortified alternatives, fortified sources of vitamin B12, iron absorption, and discussing vitamin D with a clinician.',
    keyTakeaways: [
      'Choose fortified plant milks or yogurts when skipping dairy.',
      'Ask a qualified clinician or dietitian about individual B12 and vitamin D needs.',
    ],
  },
  {
    id: 'hc-teen-nutrition',
    topic: 'nutrition',
    organization: 'HealthyChildren.org (American Academy of Pediatrics)',
    title: 'A Teenager’s Nutritional Needs',
    url: 'https://www.healthychildren.org/English/ages-stages/teen/nutrition/Pages/A-Teenagers-Nutritional-Needs.aspx',
    dateChecked: '2026-12-21',
    verificationStatus: 'verified',
    savedOfflineSummary:
      'Regular, satisfying meals support growing students. Individual needs vary widely — focus on variety and talk with a doctor or registered dietitian if you have questions.',
    keyTakeaways: [
      'Growth increases general needs for regular meals, calcium, iron, and protein.',
      'Avoid restrictive diets or calorie targets unless medically guided.',
    ],
  },
  {
    id: 'nhs-strength-flex-videos',
    topic: 'movement',
    organization: 'NHS',
    title: 'Strength and Flex exercise plan: how-to videos',
    url: 'https://www.nhs.uk/live-well/exercise/strength-and-flex-exercise-plan-how-to-videos/',
    dateChecked: '2026-12-21',
    verificationStatus: 'verified',
    savedOfflineSummary:
      'Official NHS short demonstration videos covering warm-up, posture, standing press-up, sit-to-stand, squat, and gentle stretches.',
    keyTakeaways: [
      'Focus on smooth, controlled form before increasing reps.',
      'Choose easier variations like wall press-ups or chair sit-to-stands anytime.',
      'Stop if you feel pain, dizziness, or unusual breathlessness.',
    ],
  },
  {
    id: 'aap-strength-training',
    topic: 'movement',
    organization: 'HealthyChildren.org (American Academy of Pediatrics)',
    title: 'Strength Training for Kids and Teens',
    url: 'https://www.healthychildren.org/English/healthy-living/sports/Pages/Strength-Training.aspx',
    dateChecked: '2026-12-21',
    verificationStatus: 'verified',
    savedOfflineSummary:
      'Age-appropriate guidance emphasizing proper technique, knowledgeable adult or qualified coach supervision, comfortable progression, and avoiding max-effort lifting.',
    keyTakeaways: [
      'Learn technique safely with a knowledgeable adult or qualified coach.',
      'Avoid maximal lifts, ego comparison, or training through pain.',
    ],
  },
  {
    id: 'aap-types-of-exercise',
    topic: 'movement',
    organization: 'HealthyChildren.org (American Academy of Pediatrics)',
    title: 'Types of Exercise for Teens',
    url: 'https://www.healthychildren.org/English/ages-stages/teen/fitness/pages/Types-of-Exercise.aspx',
    dateChecked: '2026-12-21',
    verificationStatus: 'verified',
    savedOfflineSummary:
      'Overview of aerobic activities (walking, cycling, sports), gentle strength, and flexibility — encouraging enjoyable variety rather than extreme pressure.',
    keyTakeaways: [
      'Mix enjoyable options like walking, balance, mobility, and beginner strength.',
      'Rest and variety keep movement sustainable.',
    ],
  },
  {
    id: 'nhs-exercise',
    topic: 'movement',
    organization: 'NHS',
    title: 'Exercise',
    url: 'https://www.nhs.uk/live-well/exercise/',
    dateChecked: '2026-12-21',
    verificationStatus: 'verified',
    savedOfflineSummary:
      'General guidance highlighting how enjoyable, steady movement like walking and gentle mobility supports wellbeing without needing extreme intensity.',
    keyTakeaways: [
      'Start gently and choose activities you can sustain comfortably.',
      'Stop if you feel pain, dizziness, or unusual breathlessness.',
    ],
  },
  {
    id: 'nhs-breathing',
    topic: 'reflection',
    organization: 'NHS',
    title: 'Breathing exercises for stress',
    url: 'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/',
    dateChecked: '2026-12-21',
    verificationStatus: 'verified',
    savedOfflineSummary:
      'Simple, unforced breathing: sit comfortably, inhale gently through your nose, and exhale comfortably through your mouth at a steady pace for a few minutes. Stop if you feel lightheaded.',
    keyTakeaways: [
      'Never force deep breaths — keep it soft and easy.',
      'Eyes-open grounding works just as well if closing your eyes feels uncomfortable.',
    ],
  },
  {
    id: 'nhs-mindfulness',
    topic: 'reflection',
    organization: 'NHS',
    title: 'Mindfulness',
    url: 'https://www.nhs.uk/mental-health/self-help/tips-and-support/mindfulness/',
    dateChecked: '2026-12-21',
    verificationStatus: 'verified',
    savedOfflineSummary:
      'Noticing the present moment gently — sounds, breath, or feet resting on the floor — without judging thoughts or expecting instant calm.',
    keyTakeaways: [
      'Brief moments of grounding count just as much as longer sessions.',
      'If distress feels heavy or ongoing, reach out to a trusted adult or professional.',
    ],
  },
];

export const RESOURCE_TOPIC_LABELS: Record<ResourceTopic, string> = {
  skin: 'Skin care',
  nutrition: 'Vegetarian nutrition',
  movement: 'Gentle movement',
  reflection: 'Breathing & reflection',
};
