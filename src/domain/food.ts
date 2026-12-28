import type { DairyPreference } from '../types/models';

export type NutrientTag = 'protein' | 'iron' | 'b12' | 'calcium' | 'vitamin-d';

export interface MealIdea {
  id: string;
  title: string;
  mealTime: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  description: string;
  containsDairy: boolean;
  ingredients: string[];
  allergens: string[];
  nutrients: NutrientTag[];
  prepNote: string;
  plantBasedAlternative?: {
    title: string;
    description: string;
    ingredients: string[];
    allergens: string[];
    nutrients: NutrientTag[];
  };
}

/** Terms strictly excluded across the entire app (no eggs, meat, or fish). */
export const ALWAYS_EXCLUDED_TERMS = [
  'egg',
  'eggs',
  'egg white',
  'egg yolk',
  'omelette',
  'mayonnaise',
  'chicken',
  'beef',
  'pork',
  'lamb',
  'turkey',
  'bacon',
  'sausage',
  'meat',
  'gelatin',
  'fish',
  'salmon',
  'tuna',
  'shrimp',
  'prawn',
  'seafood',
  'anchovy',
  'oyster sauce',
] as const;

export const DAIRY_TERMS = [
  'milk',
  'yogurt',
  'curd',
  'dahi',
  'paneer',
  'cheese',
  'butter',
  'ghee',
  'cream',
  'whey',
  'kefir',
] as const;

export const COMMON_EXCLUSION_CHIPS = [
  'peanuts',
  'tree nuts',
  'soy',
  'gluten',
  'sesame',
  'chickpeas',
  'mushrooms',
  'coconut',
  'mustard',
] as const;

export const NUTRIENT_LABELS: Record<NutrientTag, string> = {
  protein: 'Protein',
  iron: 'Iron',
  b12: 'Vitamin B12',
  calcium: 'Calcium',
  'vitamin-d': 'Vitamin D',
};

export const MEAL_IDEAS: MealIdea[] = [
  {
    id: 'dal-rice',
    title: 'Warm dal with rice & cucumber salad',
    mealTime: 'lunch',
    description: 'Comforting yellow lentils tempered gently with turmeric and cumin, served with steamed rice and sliced cucumber with lemon.',
    containsDairy: false,
    ingredients: ['yellow lentils (moong or toor dal)', 'rice', 'tomato', 'cucumber', 'lemon juice', 'turmeric', 'cumin seeds', 'cooking oil'],
    allergens: [],
    nutrients: ['protein', 'iron'],
    prepNote: 'Pair with lemon juice or tomato to support plant iron absorption.',
  },
  {
    id: 'chickpea-roti-wrap',
    title: 'Chickpea roti wrap',
    mealTime: 'lunch',
    description: 'Spiced mashed chickpeas wrapped in soft whole-wheat roti with shredded lettuce, grated carrot, and a drizzle of mint chutney.',
    containsDairy: false,
    ingredients: ['chickpeas', 'whole-wheat roti', 'carrot', 'lettuce', 'onion', 'fresh mint', 'lemon juice', 'olive or sunflower oil'],
    allergens: ['gluten', 'chickpeas'],
    nutrients: ['protein', 'iron'],
    prepNote: 'Easy to pack for school or campus.',
  },
  {
    id: 'tofu-veg-stir-fry',
    title: 'Tofu with colorful vegetables & rice',
    mealTime: 'dinner',
    description: 'Pan-warmed calcium-set tofu cubes tossed with bell peppers, broccoli, carrots, garlic, and ginger over warm rice or rice noodles.',
    containsDairy: false,
    ingredients: ['calcium-set tofu', 'bell pepper', 'broccoli', 'carrot', 'garlic', 'ginger', 'tamari or soy sauce', 'rice', 'sesame oil'],
    allergens: ['soy', 'sesame'],
    nutrients: ['protein', 'calcium', 'iron'],
    prepNote: 'Calcium-set tofu is a versatile plant source of both protein and calcium.',
  },
  {
    id: 'yogurt-fruit-bowl',
    title: 'Yogurt bowl with seasonal fruit & oats',
    mealTime: 'breakfast',
    description: 'Creamy plain yogurt topped with sliced banana or berries, rolled oats, and toasted pumpkin seeds.',
    containsDairy: true,
    ingredients: ['plain dairy yogurt', 'rolled oats', 'banana or berries', 'pumpkin seeds', 'cinnamon'],
    allergens: ['dairy', 'gluten'],
    nutrients: ['protein', 'calcium', 'b12'],
    prepNote: 'Quick morning meal with no cooking needed.',
    plantBasedAlternative: {
      title: 'Fortified plant yogurt bowl with fruit & oats',
      description: 'Plain calcium- and B12-fortified soy or oat yogurt topped with sliced banana or berries, rolled oats, and toasted pumpkin seeds.',
      ingredients: ['fortified plant yogurt (oat or soy)', 'rolled oats', 'banana or berries', 'pumpkin seeds', 'cinnamon'],
      allergens: ['gluten'],
      nutrients: ['protein', 'calcium', 'b12'],
    },
  },
  {
    id: 'fortified-oats-seeds',
    title: 'Warm porridge with fortified plant milk',
    mealTime: 'breakfast',
    description: 'Soft rolled oats cooked in fortified oat or soy milk with apple slices, cardamom, and chia or flax seeds.',
    containsDairy: false,
    ingredients: ['rolled oats', 'fortified oat milk', 'apple', 'chia seeds', 'ground cardamom'],
    allergens: ['gluten'],
    nutrients: ['calcium', 'b12', 'vitamin-d', 'iron'],
    prepNote: 'Check the carton label to see if your plant milk is fortified with calcium, B12, and vitamin D.',
  },
  {
    id: 'rajma-chawal',
    title: 'Kidney bean curry (rajma) with rice & greens',
    mealTime: 'dinner',
    description: 'Slow-simmered red kidney beans in tomato-onion gravy with a side of sauteed spinach or broccoli.',
    containsDairy: false,
    ingredients: ['red kidney beans', 'rice', 'tomato', 'onion', 'ginger', 'garlic', 'spinach', 'coriander powder', 'cooking oil'],
    allergens: [],
    nutrients: ['protein', 'iron'],
    prepNote: 'A filling, satisfying meal that reheats nicely for next-day lunches.',
  },
  {
    id: 'paneer-veg-pulao',
    title: 'Paneer & pea pulao',
    mealTime: 'dinner',
    description: 'Fragrant basmati rice cooked gently with soft paneer cubes, green peas, carrots, and mild whole spices.',
    containsDairy: true,
    ingredients: ['paneer', 'basmati rice', 'green peas', 'carrot', 'cumin seeds', 'bay leaf', 'cooking oil'],
    allergens: ['dairy'],
    nutrients: ['protein', 'calcium', 'b12'],
    prepNote: 'Warm one-pot dinner for busy study evenings.',
    plantBasedAlternative: {
      title: 'Roasted lentil & green pea pulao',
      description: 'Fragrant basmati rice cooked with cooked brown lentils, green peas, carrots, and mild whole spices.',
      ingredients: ['brown lentils', 'basmati rice', 'green peas', 'carrot', 'cumin seeds', 'bay leaf', 'cooking oil'],
      allergens: [],
      nutrients: ['protein', 'iron'],
    },
  },
  {
    id: 'hummus-veggie-plate',
    title: 'Seed butter or hummus toast with veggies',
    mealTime: 'snack',
    description: 'Whole-grain toast topped with sunflower seed butter or hummus, sliced tomato, cucumber, and a sprinkle of herbs.',
    containsDairy: false,
    ingredients: ['whole-grain bread', 'sunflower seed butter', 'tomato', 'cucumber', 'dried oregano'],
    allergens: ['gluten'],
    nutrients: ['iron', 'calcium'],
    prepNote: 'A simple study-break snack that does not need nuts or dairy.',
  },
  {
    id: 'roasted-chana-fruit',
    title: 'Roasted chickpeas & orange slices',
    mealTime: 'snack',
    description: 'Crunchy roasted chickpeas paired with fresh orange or mandarin segments.',
    containsDairy: false,
    ingredients: ['chickpeas', 'orange', 'olive oil', 'pinch of cumin'],
    allergens: ['chickpeas'],
    nutrients: ['protein', 'iron'],
    prepNote: 'Easy snack combining plant iron with vitamin C from citrus.',
  },
  {
    id: 'besan-chilla',
    title: 'Savory chickpea-flour pancake (besan chilla)',
    mealTime: 'breakfast',
    description: 'Quick egg-free savory pancake made with gram flour, finely chopped tomato, onion, coriander, and mild spices.',
    containsDairy: false,
    ingredients: ['gram flour (besan)', 'water', 'tomato', 'onion', 'fresh coriander', 'turmeric', 'cooking oil'],
    allergens: ['chickpeas'],
    nutrients: ['protein', 'iron'],
    prepNote: 'Naturally egg-free and customizable with grated zucchini or spinach.',
  },
  {
    id: 'mushroom-millet-bowl',
    title: 'Sauteed mushrooms & greens with millet',
    mealTime: 'dinner',
    description: 'Warm millet bowl topped with garlic mushrooms, kale or spinach, and roasted pumpkin seeds.',
    containsDairy: false,
    ingredients: ['millet', 'UV-exposed mushrooms', 'kale or spinach', 'garlic', 'pumpkin seeds', 'olive oil'],
    allergens: ['mushrooms'],
    nutrients: ['iron', 'vitamin-d', 'calcium'],
    prepNote: 'Some grocery stores carry UV-exposed mushrooms as a food source of vitamin D.',
  },
  {
    id: 'peanut-free-fruit-chutney',
    title: 'Poha with peas, lemon & roasted seeds',
    mealTime: 'breakfast',
    description: 'Light flattened rice flakes cooked with turmeric, peas, potatoes, mustard seeds, and finished with fresh lemon juice.',
    containsDairy: false,
    ingredients: ['flattened rice (poha)', 'green peas', 'potato', 'mustard seeds', 'curry leaves', 'lemon juice', 'pumpkin seeds', 'turmeric'],
    allergens: ['mustard'],
    nutrients: ['iron'],
    prepNote: 'Naturally egg-free, dairy-free, and nut-free when topped with seeds instead of peanuts.',
  },
];

export interface ResolvedMealIdea {
  id: string;
  title: string;
  mealTime: MealIdea['mealTime'];
  description: string;
  ingredients: string[];
  allergens: string[];
  nutrients: NutrientTag[];
  prepNote: string;
  usedPlantBasedSwap: boolean;
}

export interface NutrientGuideItem {
  id: NutrientTag;
  title: string;
  whyItMatters: string;
  everydaySourcesDairyWelcome: string[];
  everydaySourcesPlantBased: string[];
  gentleTip: string;
}

export const NUTRIENT_EDUCATION: NutrientGuideItem[] = [
  {
    id: 'protein',
    title: 'Protein',
    whyItMatters: 'Supports everyday energy, growth, muscles, and staying satisfied between meals.',
    everydaySourcesDairyWelcome: ['dal and lentils', 'beans and chickpeas', 'tofu and soy foods', 'paneer and yogurt', 'seeds and nuts (if tolerated)'],
    everydaySourcesPlantBased: ['dal and lentils', 'beans and chickpeas', 'tofu, edamame, and soy milk', 'seeds and nuts (if tolerated)', 'whole grains like oats and quinoa'],
    gentleTip: 'Eating a variety of legumes, grains, and protein foods across the day works well without needing to weigh or count grams.',
  },
  {
    id: 'iron',
    title: 'Iron',
    whyItMatters: 'Helps carry oxygen around the body and supports steady concentration and energy.',
    everydaySourcesDairyWelcome: ['lentils, beans, and chickpeas', 'fortified breakfast cereals', 'dark leafy greens (spinach, kale)', 'wholemeal bread and dried fruit'],
    everydaySourcesPlantBased: ['lentils, beans, and chickpeas', 'fortified breakfast cereals', 'tofu and pumpkin seeds', 'dark leafy greens (spinach, kale)', 'wholemeal bread and dried fruit'],
    gentleTip: 'Pairing plant iron foods with vitamin C sources like lemon juice, oranges, tomatoes, or bell peppers helps your body absorb iron more easily.',
  },
  {
    id: 'b12',
    title: 'Vitamin B12',
    whyItMatters: 'Supports healthy nerves, blood cells, and everyday stamina. Plant foods do not naturally supply reliable B12 unless fortified.',
    everydaySourcesDairyWelcome: ['milk, plain yogurt, and cheese', 'B12-fortified cereals', 'B12-fortified plant milks and nutritional yeast'],
    everydaySourcesPlantBased: ['B12-fortified plant milks and soy yogurts', 'B12-fortified breakfast cereals', 'fortified yeast extract or nutritional yeast', 'discussing B12 options with a clinician or dietitian'],
    gentleTip: 'Because you do not eat meat, fish, or eggs, checking fortified labels — and asking a clinician or dietitian what fits you — is especially helpful.',
  },
  {
    id: 'calcium',
    title: 'Calcium',
    whyItMatters: 'Important for bones, teeth, and normal muscle function — especially during student and teen growth years.',
    everydaySourcesDairyWelcome: ['milk, yogurt, and paneer', 'calcium-fortified plant milks', 'calcium-set tofu', 'sesame seeds, tahini, and leafy greens'],
    everydaySourcesPlantBased: ['calcium-fortified soy or oat milks and yogurts', 'calcium-set tofu', 'sesame seeds and tahini', 'fortified breads, figs, and leafy greens like kale'],
    gentleTip: 'Shake fortified plant milk cartons gently before pouring so added calcium stays mixed in.',
  },
  {
    id: 'vitamin-d',
    title: 'Vitamin D',
    whyItMatters: 'Works alongside calcium to support bone, muscle, and immune health. Skin makes some from sunlight, though seasons and indoor study vary.',
    everydaySourcesDairyWelcome: ['fortified milks and breakfast cereals', 'fortified spreads', 'UV-exposed mushrooms', 'checking seasonal guidance with a clinician'],
    everydaySourcesPlantBased: ['fortified plant milks and breakfast cereals', 'fortified plant spreads', 'UV-exposed mushrooms', 'checking seasonal guidance with a clinician'],
    gentleTip: 'Needs vary with sunlight, location, and growth. A doctor, pharmacist, or dietitian can advise if a vitamin D option makes sense for you — this app does not prescribe doses.',
  },
];

function containsAnyTerm(text: string, terms: readonly string[]): boolean {
  const lowered = text.toLowerCase();
  return terms.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(lowered);
  });
}

export function isStrictlyEggMeatFishFree(ingredients: string[], title = '', description = ''): boolean {
  const safeProse = `${title} ${description}`.replace(/\b(egg|meat|fish)[-\s]?free\b/gi, '');
  if (containsAnyTerm(ingredients.join(' '), ALWAYS_EXCLUDED_TERMS)) return false;
  return !containsAnyTerm(safeProse, ALWAYS_EXCLUDED_TERMS);
}

export function isDairyFreeList(ingredients: string[], allergens: string[]): boolean {
  if (allergens.some((a) => a.toLowerCase() === 'dairy')) return false;
  // Ignore explicitly plant-based substitutes such as "fortified plant yogurt", "oat milk", or "sunflower seed butter".
  const stripped = ingredients
    .join(' ')
    .replace(
      /\b(?:plant|soy|soya|oat|almond|coconut|rice|pea|cashew|hemp|peanut|sunflower(?:\s+seed)?|seed|nut)[-\s]*(?:based\s+)?(?:milk|yogurt|yoghurt|curd|butter|cream|cheese)s?\b/gi,
      '',
    );
  return !containsAnyTerm(stripped, DAIRY_TERMS);
}

/**
 * Resolves and filters meal ideas strictly respecting:
 * - Egg-free, meat-free, fish-free everywhere
 * - Dairy-free variant/exclusion when dairyPreference === 'plant-based'
 * - User-selected allergies and dislikes
 */
export function filterMealIdeas(
  meals: MealIdea[],
  options: {
    dairyPreference: DairyPreference;
    exclusions: string[];
  },
): ResolvedMealIdea[] {
  const cleanExclusions = options.exclusions
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  const results: ResolvedMealIdea[] = [];

  for (const meal of meals) {
    let resolved: ResolvedMealIdea;

    if (options.dairyPreference === 'plant-based' && meal.containsDairy) {
      if (!meal.plantBasedAlternative) continue;
      resolved = {
        id: `${meal.id}-plant`,
        title: meal.plantBasedAlternative.title,
        mealTime: meal.mealTime,
        description: meal.plantBasedAlternative.description,
        ingredients: meal.plantBasedAlternative.ingredients,
        allergens: meal.plantBasedAlternative.allergens,
        nutrients: meal.plantBasedAlternative.nutrients,
        prepNote: meal.prepNote,
        usedPlantBasedSwap: true,
      };
    } else {
      resolved = {
        id: meal.id,
        title: meal.title,
        mealTime: meal.mealTime,
        description: meal.description,
        ingredients: meal.ingredients,
        allergens: meal.allergens,
        nutrients: meal.nutrients,
        prepNote: meal.prepNote,
        usedPlantBasedSwap: false,
      };
    }

    // Hard guarantee: never suggest eggs, meat, or fish
    if (!isStrictlyEggMeatFishFree(resolved.ingredients, resolved.title, resolved.description)) {
      continue;
    }

    // Hard guarantee: never include dairy when user chooses plant-based
    if (
      options.dairyPreference === 'plant-based' &&
      !isDairyFreeList(resolved.ingredients, resolved.allergens)
    ) {
      continue;
    }

    // User allergies and dislikes
    if (cleanExclusions.length > 0) {
      const searchable = `${resolved.title} ${resolved.description} ${resolved.ingredients.join(' ')} ${resolved.allergens.join(' ')}`.toLowerCase();
      const blocked = cleanExclusions.some((term) => searchable.includes(term));
      if (blocked) continue;
    }

    results.push(resolved);
  }

  return results;
}
