import { describe, expect, it } from 'vitest';
import {
  filterMealIdeas,
  isDairyFreeList,
  isStrictlyEggMeatFishFree,
  MEAL_IDEAS,
  NUTRIENT_EDUCATION,
  type MealIdea,
} from '../domain/food';

describe('vegetarian egg-free and dairy-free food filtering', () => {
  it('ensures every built-in meal idea and plant swap is egg-free, meat-free, and fish-free', () => {
    for (const meal of MEAL_IDEAS) {
      expect(isStrictlyEggMeatFishFree(meal.ingredients, meal.title, meal.description)).toBe(true);
      if (meal.plantBasedAlternative) {
        expect(
          isStrictlyEggMeatFishFree(
            meal.plantBasedAlternative.ingredients,
            meal.plantBasedAlternative.title,
            meal.plantBasedAlternative.description,
          ),
        ).toBe(true);
      }
    }
  });

  it('removes or swaps all dairy ingredients when plant-based mode is selected', () => {
    const plantMeals = filterMealIdeas(MEAL_IDEAS, {
      dairyPreference: 'plant-based',
      exclusions: [],
    });
    expect(plantMeals.length).toBeGreaterThan(0);
    for (const meal of plantMeals) {
      expect(isDairyFreeList(meal.ingredients, meal.allergens)).toBe(true);
      expect(isStrictlyEggMeatFishFree(meal.ingredients, meal.title, meal.description)).toBe(true);
    }
    expect(plantMeals).toHaveLength(MEAL_IDEAS.length);
    expect(plantMeals.some((m) => m.title.toLowerCase().includes('fortified plant yogurt'))).toBe(true);
    expect(plantMeals.some((m) => m.usedPlantBasedSwap)).toBe(true);
  });

  it('blocks eggs, meat, fish even if injected into meal data', () => {
    const injected: MealIdea[] = [
      {
        id: 'bad-egg',
        title: 'Egg toast',
        mealTime: 'breakfast',
        description: 'Toast with eggs',
        containsDairy: false,
        ingredients: ['bread', 'eggs'],
        allergens: ['egg'],
        nutrients: ['protein'],
        prepNote: '',
      },
      {
        id: 'bad-fish',
        title: 'Grilled salmon',
        mealTime: 'dinner',
        description: 'Fish fillet',
        containsDairy: false,
        ingredients: ['salmon', 'lemon'],
        allergens: ['fish'],
        nutrients: ['protein'],
        prepNote: '',
      },
    ];
    expect(filterMealIdeas(injected, { dairyPreference: 'dairy-welcome', exclusions: [] })).toEqual([]);
    // Even if a meal claims "egg-free" in its title, real egg in ingredients must be blocked!
    const deceptive: MealIdea[] = [
      {
        id: 'sneaky',
        title: 'Egg-free style wrap',
        mealTime: 'lunch',
        description: 'Claims egg-free',
        containsDairy: false,
        ingredients: ['wrap', 'egg'],
        allergens: [],
        nutrients: ['protein'],
        prepNote: '',
      },
    ];
    expect(filterMealIdeas(deceptive, { dairyPreference: 'dairy-welcome', exclusions: [] })).toEqual([]);
  });

  it('filters user allergies and dislikes cleanly', () => {
    const noSoyOrChickpeas = filterMealIdeas(MEAL_IDEAS, {
      dairyPreference: 'plant-based',
      exclusions: ['soy', 'chickpeas', 'gluten'],
    });
    for (const meal of noSoyOrChickpeas) {
      const hay = `${meal.title} ${meal.ingredients.join(' ')} ${meal.allergens.join(' ')}`.toLowerCase();
      expect(hay).not.toContain('soy');
      expect(hay).not.toContain('chickpea');
      expect(hay).not.toContain('gluten');
    }
  });

  it('covers key vegetarian nutrients without calorie or weight targets', () => {
    const ids = NUTRIENT_EDUCATION.map((n) => n.id);
    expect(ids).toEqual(['protein', 'iron', 'b12', 'calcium', 'vitamin-d']);
    const text = JSON.stringify(NUTRIENT_EDUCATION).toLowerCase();
    expect(text).not.toMatch(/calorie budget|weight loss|fasting schedule|\b\d+\s*mcg\b|\b\d+\s*mg\b/);
  });
});
