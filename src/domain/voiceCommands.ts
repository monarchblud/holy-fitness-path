import type {
  AppState,
  ConversationActionPayload,
  MemoryCategory,
  Quest,
  QuestCategory,
  QuizTopic,
} from '../types/models';
import { addDays, getPastNDays, isQuestScheduledOnDate, toLocalDateKey } from './dates';
import { filterMealIdeas, MEAL_IDEAS } from './food';
import { getActiveCompletions } from './leveling';
import {
  findMatchingMemories,
  isPotentiallySensitiveMemory,
  MEMORY_CATEGORY_LABELS,
  retrieveRelevantMemories,
} from './memory';
import { analyzePatterns } from './patterns';
import { getSuggestedTutorialForDay, MOVEMENT_ACTIVITIES } from './movement';
import { getActiveCompletionForQuestOnDate, getSuggestedQuestsForToday } from './quests';
import { QUIZ_TOPIC_META } from './quizzes';
import { matchThemeFromText } from './themes';
import { getDeviceDateTimeSummary } from './weather';
import {
  buildSkinAssistantEducation,
  COMFORT_LABELS,
  EQUIPMENT_LABELS,
  EXPERIENCE_LABELS,
  INTEREST_LABELS,
  recommendMovementActivities,
} from './wellnessRecommendations';

export type VoiceAction = ConversationActionPayload;

export interface VoiceReply {
  text: string;
  action?: VoiceAction;
  extraActions?: VoiceAction[];
  autoCompleteQuestId?: string;
  weatherCityQuery?: string;
  askWeatherLocation?: boolean;
  searchQuery?: string;
  evidenceDates?: string[];
  tone?: 'calm' | 'warm' | 'info' | 'caution';
}

export interface VoiceContextSnapshot {
  dateKey: string;
  plannedQuests: Quest[];
  completedToday: Array<{ questId: string; title: string; category: QuestCategory; isRestOption?: boolean }>;
  skippedToday: Quest[];
  restDoneToday: boolean;
  displayName: string;
  dairyPreference: AppState['preferences']['dairyPreference'];
}

export function buildVoiceContextSnapshot(
  state: AppState,
  dateKey = toLocalDateKey(),
): VoiceContextSnapshot {
  const activeCompletionsToday = getActiveCompletions(state.completions).filter(
    (event) => event.dateKey === dateKey,
  );
  const completedToday = activeCompletionsToday.map((event) => ({
    questId: event.questId,
    title: event.questTitle,
    category: event.category,
    isRestOption: event.isRestOption,
  }));
  const plannedQuests = state.quests.filter((q) => isQuestScheduledOnDate(q, dateKey));
  const skippedToday = state.quests.filter(
    (q) => q.status === 'active' && Boolean(q.skippedDates?.includes(dateKey)),
  );
  const restDoneToday = completedToday.some(
    (item) => item.isRestOption || item.category === 'reflection',
  );

  return {
    dateKey,
    plannedQuests,
    completedToday,
    skippedToday,
    restDoneToday,
    displayName: state.preferences.displayName.trim() || 'friend',
    dairyPreference: state.preferences.dairyPreference,
  };
}

function formatTitleList(titles: string[]): string {
  if (titles.length === 0) return '';
  if (titles.length === 1) return titles[0];
  if (titles.length === 2) return `${titles[0]} and ${titles[1]}`;
  return `${titles.slice(0, -1).join(', ')}, and ${titles[titles.length - 1]}`;
}

export function findMatchingQuestsForQuery(quests: Quest[], query: string): Quest[] {
  const clean = query
    .toLowerCase()
    .replace(
      /\b(can you|please|could you|mark|my|the|quest|session|as|done|complete|completed|finished|finish|off|today|tomorrow|move|reschedule|shift|to|check|tick)\b/gi,
      ' ',
    )
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim();
  const tokens = clean.split(/\s+/).filter((t) => t.length >= 3);
  if (tokens.length === 0) return [];

  const categoryAliases: Array<{ pattern: RegExp; category: QuestCategory }> = [
    { pattern: /\b(study|studying|learn|learning|math|science|literature|homework|concept)\b/, category: 'learning' },
    { pattern: /\b(reading|book|pages)\b/, category: 'reading' },
    { pattern: /\b(move|movement|walk|walking|stretch|mobility|exercise|workout)\b/, category: 'movement' },
    { pattern: /\b(self[- ]?care|rest|water|hydrate|nap|recharge)\b/, category: 'self-care' },
    { pattern: /\b(reflect|reflection|breathing|grounding|meditat|prayer|gratitude|journal)\b/, category: 'reflection' },
    { pattern: /\b(hobby|hobbies|manhwa|comic|music|game|entertainment|fun)\b/, category: 'entertainment' },
  ];

  return quests.filter((quest) => {
    const titleLower = quest.title.toLowerCase();
    if (clean.length >= 3 && titleLower.includes(clean)) return true;
    if (tokens.some((tok) => titleLower.includes(tok))) return true;
    return categoryAliases.some(
      (alias) => alias.pattern.test(clean) && quest.category === alias.category,
    );
  });
}

const APPEARANCE_OR_WEIGHT_PATTERN =
  /\b(attractiveness|rate my face|how (good|ugly|pretty|handsome) (do i|i) look|symmetry|pore size|remove pores|bleach|skin score|body score|bmi|ideal weight|target weight|weight loss|lose weight|count calories|calorie budget|calorie deficit|fasting)\b/i;

const DIAGNOSIS_PATTERN =
  /\b(diagnos|do i have acne|prescrib|what medicine|what pill|dosage|dose of|is this rash|is this infected)\b/i;

const PAIN_OR_DIZZY_PATTERN =
  /\b(chest pain|dizzy|dizziness|faint|faintness|short of breath|breathless|hurts? to move|sharp pain|feel pain|in pain)\b/i;

const DISTRESS_PATTERN =
  /\b(hopeless|hurt myself|self[- ]?harm|end it all|give up on life|suicid|want to die|cannot go on)\b/i;

const EXPLICIT_COMPLETE_PATTERN =
  /\b(mark|complete|finish|check off|tick off)\b.*\b(done|complete|completed|finished|off)\b|\bmark\s+(my\s+)?\w+|\bcomplete\s+(my\s+)?\w+/i;

const RESCHEDULE_TOMORROW_PATTERN =
  /\b(move|reschedule|shift|push)\b.*\btomorrow\b/i;

const QUESTION_ABOUT_DONE_PATTERN =
  /^(what|which|have i|did i|show|list)\b.*\b(finish|finished|done|complete|completed)\b|\bwhat (have i|did i) (finish|finished|complete|completed|do|done)\b/i;

const SKIP_EXERCISE_PATTERN =
  /\b(don'?t|do not|skip|miss|missed|skipping|no)\b.*\b(exercise|workout|move|movement|walk|stretch|calisthenics)\b|\bexercise\b.*\b(affect|hurt|ruin|penalty|bad|lose|streak)\b/i;

function guessMemoryCategory(content: string): MemoryCategory {
  if (/\b(goal|aim|want to become|build|improve)\b/i.test(content)) return 'goal';
  if (/\b(food|eat|vegetarian|vegan|dairy|egg|allergy|dislike)\b/i.test(content)) return 'food';
  if (/\b(study|subject|exam|math|science|history|literature)\b/i.test(content)) return 'study';
  if (/\b(afternoon|morning|evening|schedule|busy|pm|am)\b/i.test(content)) return 'schedule';
  if (/\b(prayer|spiritual|faith|tradition|meditat|values)\b/i.test(content)) return 'spiritual';
  if (/\b(struggle|challenge|hard for me|difficult)\b/i.test(content)) return 'challenge';
  if (/\b(manhwa|comic|music|game|hobby|enjoy|like)\b/i.test(content)) return 'interest';
  if (/\b(brief|calm|short|secular|tone)\b/i.test(content)) return 'communication';
  return 'other';
}

/**
 * Local, offline, rule-based responder for Daily Path.
 * Reads ONLY minimal live local state + relevant explicitly saved memories.
 * Never invents completions, memories, or diagnoses; never claims to be human or ChatGPT.
 */
export function respondToVoiceOrTextPrompt(
  rawInput: string,
  state: AppState,
  todayKey = toLocalDateKey(),
): VoiceReply {
  const input = rawInput.trim();
  const lowered = input.toLowerCase();
  const ctx = buildVoiceContextSnapshot(state, todayKey);

  if (!input) {
    return {
      text: `Ready whenever you are, ${ctx.displayName}. Try "How am I doing today?", "Change to Murim Sanctuary", "Open my wallpaper gallery", "Give me a short quiz", or "Search Google for...".`,
      tone: 'calm',
    };
  }

  // Distress safety
  if (DISTRESS_PATTERN.test(lowered)) {
    return {
      text: `It sounds like things feel really heavy right now, ${ctx.displayName}. I am Rose, an automated helper inside Daily Path — not a human or clinician. Please reach out to a trusted adult, family member, school counselor, doctor, or local support line.`,
      action: { type: 'navigate', route: 'reflect', label: 'Open Reflection & support note' },
      tone: 'warm',
    };
  }

  // Physical safety
  if (PAIN_OR_DIZZY_PATTERN.test(lowered)) {
    return {
      text: 'Please stop activity right away, rest somewhere safe, and tell a trusted adult or seek medical advice if you notice pain, dizziness, faintness, or unusual breathlessness. I cannot diagnose symptoms or prescribe exercise.',
      action: { type: 'navigate', route: 'movement', label: 'Open Movement safety pause' },
      tone: 'caution',
    };
  }

  // Strict boundaries
  if (APPEARANCE_OR_WEIGHT_PATTERN.test(lowered)) {
    return {
      text: 'Daily Path never evaluates attractiveness, grades skin or symmetry, sets weight targets, counts calories, or uses fasting plans. Natural pores and variation are normal. I can open gentle skin basics or regular vegetarian meal ideas instead.',
      action: { type: 'navigate', route: 'resources', label: 'Open saved guidance & resources' },
      tone: 'info',
    };
  }

  if (DIAGNOSIS_PATTERN.test(lowered)) {
    return {
      text: 'I am Rose, an automated AI helper — not a clinician, and Daily Path is not a medical device. I cannot diagnose conditions, prescribe products, or suggest supplement doses — please check with a doctor, dermatologist, or qualified dietitian.',
      action: { type: 'navigate', route: 'resources', label: 'Open trusted resources' },
      tone: 'info',
    };
  }

  if (/\b(are you chatgpt|are you human|are you a doctor|unlimited knowledge|who are you)\b/i.test(lowered)) {
    return {
      text: `I am Rose, Daily Path’s automated AI assistant — not a human, clinician, or ChatGPT. In Local Rule Mode I handle quests, memories, themes, quizzes, date/time, and weather (when online). Connect Gemini AI in Settings for open conversation and web search.`,
      tone: 'info',
    };
  }

  // Web search intent ("Search Google for ...", "Search the web for ...")
  const searchMatch = input.match(
    /^(?:please\s+)?(?:search\s+(?:google|the\s+web)\s+for|google\s+search|look\s+up|find\s+news\s+(?:about|on))\s+(.+)/i,
  );
  if (searchMatch) {
    const query = searchMatch[1].replace(/[?.!]+$/, '').trim();
    if (query) {
      return {
        text: `Searching the web for “${query}” — I will open the holographic results panel beside me with source links.`,
        searchQuery: query,
        action: { type: 'web-search', searchQuery: query, label: `Search “${query.slice(0, 32)}”` },
        tone: 'info',
      };
    }
  }
  if (/\b(search the web|search google)\b/i.test(lowered)) {
    return {
      text: 'Tell me what topic you would like me to look up — for example, “Search Google for photosynthesis” or “Search the web for today’s astronomy news”.',
      tone: 'info',
    };
  }

  // Theme change natural action ("Change to Murim Sanctuary", "Switch theme to Shadow System")
  if (/\b(change|switch|set|use|apply)\b.*\b(theme|to)\b/i.test(lowered)) {
    const matchedTheme = matchThemeFromText(input);
    if (matchedTheme) {
      return {
        text: `Ready to switch your atmosphere to ${matchedTheme.name} — ${matchedTheme.description} Tap below to apply it.`,
        action: {
          type: 'change-theme',
          themeId: matchedTheme.id,
          label: `Switch to ${matchedTheme.name}`,
        },
        tone: 'calm',
      };
    }
  }

  // Short quiz natural action ("Give me a short quiz", "Quiz me on math")
  if (/\b(quiz|trivia|test me|practice questions?)\b/i.test(lowered)) {
    let topic: QuizTopic = 'general';
    if (/\b(math|science|school|biology|physics|literature)\b/i.test(lowered)) topic = 'school';
    else if (/\b(vocab|vocabulary|word|words)\b/i.test(lowered)) topic = 'vocabulary';
    else if (/\b(read|reading|passage|comprehension)\b/i.test(lowered)) topic = 'reading';
    else if (/\b(logic|puzzle|reasoning|sequence)\b/i.test(lowered)) topic = 'logic';
    else if (/\b(manhwa|solo leveling|blue lock|eleceed|murim|hunter)\b/i.test(lowered)) topic = 'manhwa';
    const meta = QUIZ_TOPIC_META[topic];
    return {
      text: `Let’s do a short ${meta.label} quiz — explanations included, zero pressure, and modest optional XP capped daily.`,
      action: { type: 'open-quiz', quizTopic: topic, label: `Start ${meta.short} quiz` },
      tone: 'calm',
    };
  }

  // Explain active AI / voice mode transparently
  if (/\b(what|which)\s+(ai|mode|model|voice)\b|\b(active|current)\s+(ai|mode)\b|\bare you online\b/i.test(lowered)) {
    const mode = state.aiSettings.providerMode;
    const modeText =
      mode === 'gemini-live'
        ? `Gemini Live Voice (${state.aiSettings.geminiLiveModel}, voice ${state.aiSettings.geminiLiveVoice})`
        : mode === 'custom-ai-proxy'
          ? 'Gemini AI Chat (typed replies with bounded fallback chain)'
          : 'Local Rule Mode (offline, free, limited to built-in app commands and saved context)';
    const voiceEngine = state.preferences.voice.ttsEngine ?? 'auto';
    return {
      text: `Currently selected mode: ${modeText}. Spoken text engine: ${voiceEngine} (local Piper reference is en_GB-jenny_dioco-medium at +60 cents / soft reverb when available; Gemini Live uses separate cloud voices).`,
      tone: 'info',
    };
  }

  // Open 30-Day Practice Journal
  if (/\b(30[- ]?day|practice journal|practice calendar|open journal)\b/i.test(lowered)) {
    const active = state.practiceJournal.projects.find(
      (p) => p.id === state.practiceJournal.activeProjectId,
    );
    const done = active ? active.days.filter((d) => d.status === 'completed').length : 0;
    const rest = active ? active.days.filter((d) => d.status === 'rest').length : 0;
    return {
      text: active
        ? `Opening your 30-Day Practice Journal (“${active.title}” — ${done} completed, ${rest} rest days honored, status: ${active.status}).`
        : 'Opening your 30-Day Practice Journal — choose an optional sample or create your own project.',
      action: { type: 'navigate', route: 'journal30', label: 'Open 30-Day Journal' },
      tone: 'calm',
    };
  }

  // Saved / bookmarked movement activities
  if (/\b(saved|bookmarked)\s+(activities|tutorials|movements|exercises)\b/i.test(lowered)) {
    const ids = state.movement.bookmarkedIds ?? [];
    if (ids.length === 0) {
      return {
        text: 'You have not bookmarked any movement activities yet. Open the Movement Library and tap the bookmark icon on any card you like.',
        action: { type: 'navigate', route: 'movement', label: 'Open Movement Library' },
        tone: 'calm',
      };
    }
    const titles = MOVEMENT_ACTIVITIES.filter((a) => ids.includes(a.id)).map((a) => a.title);
    return {
      text: `Your saved movement activities (${titles.length}): ${formatTitleList(titles)}.`,
      action: { type: 'navigate', route: 'movement', label: 'Open Movement Library' },
      tone: 'calm',
    };
  }

  // "Show me today's tutorial"
  if (/\btoday'?s\s+(tutorial|exercise|movement|demo)\b/i.test(lowered)) {
    const dayNum = Number(ctx.dateKey.slice(8, 10)) || 1;
    const tut = getSuggestedTutorialForDay(dayNum);
    return {
      text: `Today’s gentle tutorial suggestion is ${tut.title} (${tut.durationHint}). Start: ${tut.startingPosition} Easier option: ${tut.easierAlternative} ${tut.stopGuidance}`,
      action: {
        type: 'open-tutorial',
        tutorialActivityId: tut.id,
        label: `Open ${tut.title}`,
      },
      tone: 'calm',
    };
  }

  // "How do I do cat-cow comfortably?"
  if (/\bcat[- ]?cow\b/i.test(lowered)) {
    const catCow = MOVEMENT_ACTIVITIES.find((a) => a.id === 'cat-cow-quadruped')!;
    return {
      text: `For comfortable cat-cow: ${catCow.startingPosition} Move smoothly on 4–6 slow breaths — round gently on exhale and soften slightly on inhale without cranking your head up. Easier option: ${catCow.easierAlternative} ${catCow.stopGuidance}`,
      action: {
        type: 'open-tutorial',
        tutorialActivityId: 'cat-cow-quadruped',
        label: 'Open Cat-Cow animation',
      },
      extraActions: [
        {
          type: 'open-tutorial',
          tutorialActivityId: 'cat-cow-seated',
          label: 'Seated Cat-Cow variation',
        },
      ],
      tone: 'calm',
    };
  }

  // "What can I do instead if my neck feels sore?"
  if (/\bneck\b.*\b(sore|stiff|hurt|hurts|tight|ache|aching|pain)\b|\b(sore|stiff|painful)\s+neck\b/i.test(lowered)) {
    return {
      text: 'Skip neck exercises right away if your neck feels sore — never push through pain or do high-rep neck sets. Instead, choose rest, gentle walking, or a comfortable seated ankle/wrist reset with zero neck strain. If soreness persists, worsens, or includes tingling, numbness, or dizziness, speak with a trusted adult or clinician.',
      action: {
        type: 'choose-rest',
        label: 'Log a rest choice today',
      },
      extraActions: [
        {
          type: 'open-tutorial',
          tutorialActivityId: 'comfortable-walk',
          label: 'Comfortable easy walk',
        },
        {
          type: 'open-tutorial',
          tutorialActivityId: 'seated-10min-routine',
          label: 'Gentle seated reset',
        },
      ],
      tone: 'caution',
    };
  }

  // "What did I complete this week?"
  if (/\b(complete|completed|finish|finished|do|done)\b.*\bthis week\b|\bweekly\s+(progress|summary|recap)\b/i.test(lowered)) {
    const weekDays = new Set(getPastNDays(ctx.dateKey, 7));
    const weekQuests = getActiveCompletions(state.completions).filter((c) => weekDays.has(c.dateKey));
    const weekFocus = state.timer.sessions.filter((s) => weekDays.has(s.dateKey));
    const weekMoves = state.movement.logs.filter((m) => weekDays.has(m.dateKey) && m.feltComfortable);
    const weekJournalDays = state.practiceJournal.projects.reduce(
      (sum, p) =>
        sum + p.days.filter((d) => d.status === 'completed' && d.dateKey && weekDays.has(d.dateKey)).length,
      0,
    );
    const titles = Array.from(new Set(weekQuests.map((c) => c.questTitle))).slice(0, 5);
    const questLine =
      weekQuests.length > 0
        ? `${weekQuests.length} quest completion(s) (${formatTitleList(titles)})`
        : 'no quest completions logged yet';
    return {
      text: `Over the past 7 days (ending ${ctx.dateKey}), your saved records show: ${questLine}, ${weekFocus.length} confirmed focus session(s), ${weekMoves.length} comfortable movement/rest log(s), and ${weekJournalDays} completed 30-day journal day(s). Quiet weeks carry zero penalty.`,
      action: { type: 'navigate', route: 'progress', label: 'Open Weekly Recap' },
      tone: 'calm',
    };
  }

  // Open Private Wellness / Skin check-in / Movement check-in
  if (/\b(private wellness|open wellness|wellness section|skin check[- ]?in|movement check[- ]?in)\b/i.test(lowered)) {
    return {
      text: 'Opening Private Wellness with your camera-free skin check-in, beginner movement check-in, optional live mirror, and clear local-storage disclosures.',
      action: { type: 'navigate', route: 'wellness', label: 'Open Private Wellness' },
      tone: 'calm',
    };
  }

  // "What did I complete today?"
  if (/\bwhat\s+(did|have)\s+i\s+(complete|completed|finish|finished|do|done)\s+today\b/i.test(lowered)) {
    const questTitles = ctx.completedToday.map((c) => c.title);
    const todayMoves = state.movement.logs.filter((m) => m.dateKey === ctx.dateKey && m.feltComfortable);
    const todayFocus = state.timer.sessions.filter((s) => s.dateKey === ctx.dateKey);
    const parts: string[] = [];
    if (questTitles.length > 0) parts.push(`Quests: ${formatTitleList(questTitles)}`);
    if (todayMoves.length > 0) {
      parts.push(`Movement/rest: ${formatTitleList(todayMoves.map((m) => m.routineTitle || m.activityTitle))}`);
    }
    if (todayFocus.length > 0) parts.push(`${todayFocus.length} focus session(s)`);
    if (parts.length === 0) {
      return {
        text: `Nothing is marked complete yet today (${ctx.dateKey}), and that is completely okay. Start with one tiny quest, a gentle break, or a rest day.`,
        action: { type: 'navigate', route: 'today', label: 'Open Today' },
        tone: 'calm',
      };
    }
    return {
      text: `Completed today (${ctx.dateKey}): ${parts.join(' • ')}.`,
      action: { type: 'navigate', route: 'today', label: 'Open Today' },
      tone: 'calm',
    };
  }

  // "Open my last exercise tutorial"
  if (/\b(last|previous|recent)\s+(exercise|movement|activity)\s+tutorial\b|\bopen my last tutorial\b/i.test(lowered)) {
    const lastId =
      state.meta.lastExerciseTutorialId ||
      state.movement.logs.find((l) => l.activityId && l.activityId !== 'routine-summary')?.activityId;
    const found = lastId ? MOVEMENT_ACTIVITIES.find((a) => a.id === lastId) : undefined;
    if (found) {
      return {
        text: `Opening your last exercise tutorial: ${found.title} (${found.durationHint}).`,
        action: {
          type: 'open-tutorial',
          tutorialActivityId: found.id,
          label: `Open ${found.title}`,
        },
        tone: 'calm',
      };
    }
    const dayNum = Number(ctx.dateKey.slice(8, 10)) || 1;
    const fallbackTut = getSuggestedTutorialForDay(dayNum);
    return {
      text: `You haven’t opened a specific exercise tutorial yet, so here is a gentle starter: ${fallbackTut.title}.`,
      action: {
        type: 'open-tutorial',
        tutorialActivityId: fallbackTut.id,
        label: `Open ${fallbackTut.title}`,
      },
      tone: 'calm',
    };
  }

  // "What should I study next?"
  if (/\bwhat\s+(should|can)\s+i\s+study\s+next\b|\bnext\s+study\s+task\b/i.test(lowered)) {
    const openTasks = state.study.tasks
      .filter((t) => !t.completed)
      .sort((a, b) => (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99'));
    const activeBook = state.study.books.find((b) => !b.finished);
    if (openTasks.length > 0) {
      const next = openTasks[0];
      return {
        text: `Next open study task: “${next.title}” (${next.subject}${next.dueDate ? `, due ${next.dueDate}` : ''}).${activeBook ? ` You also have “${activeBook.title}” in your reading list.` : ''}`,
        action: { type: 'navigate', route: 'study', label: 'Open Study' },
        tone: 'calm',
      };
    }
    if (activeBook) {
      return {
        text: `All study tasks are clear! You could enjoy a calm chapter of “${activeBook.title}” or take a restful break.`,
        action: { type: 'navigate', route: 'study', label: 'Open Study' },
        tone: 'calm',
      };
    }
    return {
      text: 'You have no open study tasks saved right now. Add a small task inside Study whenever you are ready, or enjoy a quiet break.',
      action: { type: 'navigate', route: 'study', label: 'Open Study' },
      tone: 'calm',
    };
  }

  // "How do I restore my backup?"
  if (/\b(how do i |help )?(restore|import)\s+(my )?(backup|data|json)\b/i.test(lowered)) {
    return {
      text: 'To restore a backup: open Settings → Data, backups & privacy → Import backup (.json), select your saved .json file, preview the counts, and click “Replace current data with backup”. For safety, remote AI consent switches reset after import.',
      action: { type: 'navigate', route: 'settings', label: 'Open Backup Settings' },
      tone: 'info',
    };
  }

  // Explain why a suggestion was made / saved movement preferences
  if (/\b(why (did|do) you suggest|explain (that|this|the) suggestion|why this (suggestion|exercise))\b/i.test(lowered)) {
    const checkIn = state.movement.lastCheckIn;
    if (checkIn) {
      const rec = recommendMovementActivities(checkIn);
      const top = rec.recommendations[0];
      return {
        text: `I suggested ${top.activity.title} based on your saved movement preferences (${EXPERIENCE_LABELS[checkIn.experienceLevel]}, ${COMFORT_LABELS[checkIn.comfort]}, equipment: ${checkIn.availableEquipment.map((e) => EQUIPMENT_LABELS[e]).join(', ')}). Reason: ${top.reason} You can always skip or swap any suggestion inside Private Wellness.`,
        action: { type: 'navigate', route: 'wellness', label: 'Change or skip in Wellness' },
        extraActions: [
          {
            type: 'open-tutorial',
            tutorialActivityId: top.activity.id,
            label: `Open ${top.activity.title}`,
          },
        ],
        tone: 'calm',
      };
    }
    const dayNum = Number(ctx.dateKey.slice(8, 10)) || 1;
    const tut = getSuggestedTutorialForDay(dayNum);
    return {
      text: `You haven’t saved a movement check-in yet, so today’s default suggestion (${tut.title}) is simply a calm, low-rep beginner option rotated gently by day. Save your experience, comfort, and equipment inside Private Wellness to tailor suggestions and explain why each was picked.`,
      action: { type: 'navigate', route: 'wellness', label: 'Open Movement Check-In' },
      tone: 'calm',
    };
  }

  // Skip or swap suggestion using saved preferences
  if (/\b(skip (that|this|today'?s) suggestion|different suggestion|another (movement|exercise|option|suggestion)|swap (that|this) suggestion)\b/i.test(lowered)) {
    const checkIn = state.movement.lastCheckIn ?? {
      experienceLevel: 'gentle-beginner' as const,
      availableEquipment: ['none', 'chair'] as const,
      comfort: 'feeling-good' as const,
      interests: ['neck-shoulders', 'recovery-rest'] as const,
    };
    const firstPass = recommendMovementActivities({
      experienceLevel: checkIn.experienceLevel,
      availableEquipment: [...checkIn.availableEquipment],
      comfort: checkIn.comfort,
      interests: [...checkIn.interests],
    });
    const skippedFirst = firstPass.recommendations[0]?.activity.id;
    const altPass = recommendMovementActivities(
      {
        experienceLevel: checkIn.experienceLevel,
        availableEquipment: [...checkIn.availableEquipment],
        comfort: checkIn.comfort,
        interests: [...checkIn.interests],
      },
      skippedFirst ? [skippedFirst] : [],
    );
    const alt = altPass.recommendations[0];
    return {
      text: `No problem — skipped ${firstPass.recommendations[0]?.activity.title ?? 'that option'}. Alternative idea: ${alt.activity.title} (${alt.activity.durationHint}). Why: ${alt.reason} Or choose a rest day anytime with zero penalty.`,
      action: {
        type: 'open-tutorial',
        tutorialActivityId: alt.activity.id,
        label: `Open ${alt.activity.title}`,
      },
      extraActions: [{ type: 'choose-rest', label: 'Choose rest instead' }],
      tone: 'calm',
    };
  }

  // Saved movement preferences summary
  if (/\b(my|saved)\s+(movement|exercise|wellness)\s+preferences\b/i.test(lowered)) {
    const checkIn = state.movement.lastCheckIn;
    if (!checkIn) {
      return {
        text: 'No movement check-in preferences are saved yet. Open Private Wellness → Movement Check-In to choose your experience level, comfort, equipment, and interests.',
        action: { type: 'navigate', route: 'wellness', label: 'Open Movement Check-In' },
        tone: 'calm',
      };
    }
    return {
      text: `Your latest movement preferences (${checkIn.dateKey}): ${EXPERIENCE_LABELS[checkIn.experienceLevel]}, comfort: ${COMFORT_LABELS[checkIn.comfort]}, equipment: ${checkIn.availableEquipment.map((e) => EQUIPMENT_LABELS[e]).join(', ')}, interests: ${checkIn.interests.map((i) => INTEREST_LABELS[i]).join(', ') || 'none selected'}.`,
      action: { type: 'navigate', route: 'wellness', label: 'Update Preferences' },
      tone: 'calm',
    };
  }

  // General skin ingredient education (zero anti-aging / zero diagnosis / zero appearance scoring)
  if (/\b(ingredient|ingredients|product|products|gentle skin|dryness|dark marks|breakouts?|irritation|sensitivity)\b/i.test(lowered)) {
    const tags: Array<'dryness' | 'breakout-concern' | 'dark-marks' | 'irritation' | 'sensitivity' | 'oiliness'> = [];
    if (lowered.includes('dry')) tags.push('dryness');
    if (lowered.includes('breakout') || lowered.includes('acne') || lowered.includes('pimple')) tags.push('breakout-concern');
    if (lowered.includes('dark mark')) tags.push('dark-marks');
    if (lowered.includes('irritat') || lowered.includes('red')) tags.push('irritation');
    if (lowered.includes('sensitiv') || lowered.includes('sting')) tags.push('sensitivity');
    if (tags.length === 0 && state.skin[0]?.tags?.length) {
      for (const t of state.skin[0].tags) {
        if (['dryness', 'breakout-concern', 'dark-marks', 'irritation', 'sensitivity', 'oiliness'].includes(t)) {
          tags.push(t as typeof tags[number]);
        }
      }
    }
    const plan = buildSkinAssistantEducation({
      tags,
      currentProducts: state.skin[0]?.currentProducts,
      reactions: state.skin[0]?.productReactions,
    });
    const ingNames = plan.ingredients.map((i) => i.name).join(', ');
    return {
      text: `General gentle ingredient education (no anti-aging claims or medical diagnosis): consider learning about ${ingNames}. ${plan.professionalGuidance}`,
      action: { type: 'navigate', route: 'wellness', label: 'Open Skin Assistant' },
      tone: 'calm',
    };
  }

  // Camera privacy & what Daily Path stores
  if (
    /\b(camera|mirror|photo|image)\b.*\b(ai|save|saved|store|stored|upload|send|see|watch|hack)\b|\b(see|watch|view|send|upload|save|store)\b.*\b(camera|mirror|photo|image)\b|\bwhat (does daily path|do you) store\b|\bimpossible to hack\b/i.test(
      lowered,
    )
  ) {
    return {
      text: 'No camera images are ever captured, saved, uploaded, or included in AI requests — the live mirror plays strictly in memory and stops immediately when you click Stop Camera or leave the page. Daily Path stores your text notes, quests, check-ins, and history in unencrypted browser localStorage on this device. No web app can be guaranteed impossible to hack.',
      action: { type: 'navigate', route: 'wellness', label: 'Review Privacy Details' },
      tone: 'calm',
    };
  }

  // Actual completed activities (movement logs + quests)
  if (/\b(completed|done|logged)\s+(activities|exercises|movements|workouts|routines)\b|\b(activities|exercises|movements)\s+(have i|did i)\s+(complete|completed|do|done|log|logged)\b|\bmovement history\b/i.test(lowered)) {
    const practiceLogs = state.movement.logs.filter(
      (m) => m.feltComfortable && !m.isRest && m.activityId !== 'rest-recovery',
    );
    const activeQuestCount = getActiveCompletions(state.completions).length;
    if (practiceLogs.length === 0) {
      return {
        text: `You have no completed movement activities logged yet (and ${activeQuestCount} total quest completion(s) saved). You can log any comfortable practice or start a guided routine inside Movement or Private Wellness.`,
        action: { type: 'navigate', route: 'movement', label: 'Open Movement Library' },
        tone: 'calm',
      };
    }
    const recentTitles = practiceLogs
      .slice(0, 5)
      .map((m) => `${m.routineTitle || m.activityTitle} (${m.dateKey})`);
    return {
      text: `You have ${practiceLogs.length} comfortable movement/routine log(s) saved on this device. Most recent: ${formatTitleList(recentTitles)}. (Plus ${activeQuestCount} total quest completion(s).)`,
      action: { type: 'navigate', route: 'movement', label: 'Open Progress & History' },
      tone: 'calm',
    };
  }

  // Actual rest days history
  if (/\b(how many|show|list|when was my last|my)\s+rest\s+day(s)?\b|\brest\s+history\b/i.test(lowered)) {
    const restDates = new Set<string>();
    for (const m of state.movement.logs) {
      if (m.isRest || m.activityId === 'rest-recovery') restDates.add(m.dateKey);
    }
    for (const c of getActiveCompletions(state.completions)) {
      if (c.isRestOption) restDates.add(c.dateKey);
    }
    for (const proj of state.practiceJournal.projects) {
      for (const day of proj.days) {
        if (day.status === 'rest' && day.dateKey) restDates.add(day.dateKey);
      }
    }
    const sorted = Array.from(restDates).sort().reverse();
    if (sorted.length === 0) {
      return {
        text: 'No rest days are logged yet — and remember, taking a rest day anytime counts equally with practice and creates zero debt.',
        action: { type: 'choose-rest', label: 'Log a rest day today' },
        tone: 'calm',
      };
    }
    return {
      text: `Your saved records show ${sorted.length} rest day(s) honored. Most recent: ${sorted.slice(0, 5).join(', ')}. Rest supports recovery with zero penalty.`,
      action: { type: 'navigate', route: 'wellness', label: 'Open Private Wellness' },
      tone: 'warm',
    };
  }

  // "How do I do <exercise>?" / "instructions for <exercise>"
  if (/\b(how do i do|instructions? for|steps? for)\b/i.test(lowered)) {
    const matchedAct = MOVEMENT_ACTIVITIES.find((a) => {
      const hay = `${a.title} ${a.id}`.toLowerCase();
      return (
        (lowered.includes('cat-cow') || lowered.includes('cat cow')) && a.id === 'cat-cow-quadruped' ||
        (lowered.includes('bird-dog') || lowered.includes('bird dog')) && a.id === 'bird-dog-gentle' ||
        (lowered.includes('t-raise') || lowered.includes('t raise') || lowered.includes('t-pose')) && a.id === 'standing-t-raise' ||
        (lowered.includes('child') && a.id === 'childs-pose-recovery') ||
        (lowered.includes('sit-to-stand') || lowered.includes('sit to stand')) && a.id === 'supported-sit-to-stand' ||
        (lowered.includes('wall') && lowered.includes('scapular') && a.id === 'scapular-wall-glide') ||
        (lowered.includes('wall') && (lowered.includes('press') || lowered.includes('push')) && a.id === 'wall-push-ups') ||
        (lowered.includes('neck turn') && a.id === 'gentle-neck-turns') ||
        (lowered.includes('neck tilt') && a.id === 'gentle-neck-tilt') ||
        (lowered.includes('shoulder-blade') || lowered.includes('shoulder blade')) && a.id === 'shoulder-blade-squeeze' ||
        (lowered.includes('squat') && a.id === 'beginner-squat') ||
        (lowered.includes('calf') && a.id === 'calf-stretch') ||
        (lowered.includes('balance') && a.id === 'nhs-balance-class') ||
        (lowered.includes('walk') && a.id === 'comfortable-walk') ||
        hay.includes(lowered.replace(/.*(how do i do|instructions? for|steps? for)\s*/i, '').replace(/[?.,!]/g, '').trim())
      );
    });
    if (matchedAct) {
      return {
        text: `${matchedAct.title} (${matchedAct.durationHint}): Start — ${matchedAct.startingPosition} Finish — ${matchedAct.finishingPosition} Easier option: ${matchedAct.easierAlternative} ${matchedAct.stopGuidance}`,
        action: {
          type: 'open-tutorial',
          tutorialActivityId: matchedAct.id,
          label: `Open ${matchedAct.title} tutorial`,
        },
        tone: 'calm',
      };
    }
  }

  // "Can I make today a rest day?"
  if (/\b(make today a rest day|can i rest today|take a rest day)\b/i.test(lowered)) {
    return {
      text: `Yes, ${ctx.displayName} — you can always make today a rest day. Rest counts equally with movement or study, creates zero debt, and never removes your progress or rank.`,
      action: { type: 'choose-rest', label: 'Make today a rest day' },
      tone: 'warm',
    };
  }

  // Play a specific verified tutorial on request
  if (/\b(play|watch|show|open)\b.*\b(tutorial|video|demo)\b/i.test(lowered)) {
    const matches = MOVEMENT_ACTIVITIES.filter((a) => {
      const hay = `${a.title} ${a.category} ${a.id}`.toLowerCase();
      return (
        ((lowered.includes('sit-to-stand') || lowered.includes('sit to stand')) && hay.includes('sit-to-stand')) ||
        ((lowered.includes('wall') || lowered.includes('press-up') || lowered.includes('push-up')) && hay.includes('scapular-wall')) ||
        (lowered.includes('scapular') && hay.includes('scapular')) ||
        (lowered.includes('neck') && hay.includes('neck')) ||
        (lowered.includes('shoulder') && hay.includes('shoulder')) ||
        (lowered.includes('cat-cow') || lowered.includes('cat cow')) && hay.includes('cat-cow') ||
        (lowered.includes('seated') && hay.includes('seated')) ||
        (lowered.includes('balance') && hay.includes('balance')) ||
        (lowered.includes('squat') && hay.includes('squat')) ||
        (lowered.includes('calf') && hay.includes('calf')) ||
        (lowered.includes('upper back') && hay.includes('upper-back'))
      );
    });
    if (matches.length === 1) {
      return {
        text: `Opening the ${matches[0].title} animated tutorial inside the Movement Library (no autoplay).`,
        action: {
          type: 'open-tutorial',
          tutorialActivityId: matches[0].id,
          label: `Open ${matches[0].title} tutorial`,
        },
        tone: 'calm',
      };
    }
    if (matches.length > 1) {
      return {
        text: 'More than one tutorial matched — which one would you like to open?',
        extraActions: matches.slice(0, 4).map((m) => ({
          type: 'open-tutorial' as const,
          tutorialActivityId: m.id,
          label: m.title,
        })),
        tone: 'info',
      };
    }
    return {
      text: 'Which tutorial would you like to open? Try “Show me today’s tutorial”, “How do I do cat-cow comfortably?”, “Play the sit-to-stand tutorial”, or “Play the balance tutorial”.',
      action: { type: 'navigate', route: 'movement', label: 'Open Exercise Library' },
      tone: 'info',
    };
  }

  // Open movement library explicitly
  if (/\b(movement library|open movement|activity library)\b/i.test(lowered)) {
    return {
      text: 'Opening the searchable Movement Library with verified NHS tutorials, seated options, and rest cards.',
      action: { type: 'navigate', route: 'movement', label: 'Open Movement Library' },
      tone: 'calm',
    };
  }

  // Open 30-day practice journal / tutorials hints in default fallback
  if (/\b(how am i doing|how is my day|my progress today|today'?s summary|status today)\b/i.test(lowered)) {
    const completedIds = new Set(ctx.completedToday.map((c) => c.questId));
    const openQuests = ctx.plannedQuests.filter((q) => !completedIds.has(q.id));
    const donePart =
      ctx.completedToday.length > 0
        ? `Completed today (${ctx.dateKey}): ${formatTitleList(ctx.completedToday.map((c) => c.title))}.`
        : `Completed today (${ctx.dateKey}): none yet.`;
    const openPart =
      openQuests.length > 0
        ? ` Open quests: ${formatTitleList(openQuests.map((q) => q.title))}.`
        : ' No open planned quests remain for today.';
    return {
      text: `Here is your actual snapshot, ${ctx.displayName}. ${donePart}${openPart} Rest counts equally with action, and nothing here carries a penalty.`,
      action: { type: 'navigate', route: 'today', label: 'Open Today' },
      tone: 'calm',
    };
  }

  // Date & time from device with time zone
  if (/\b(what day is it|what'?s the date|today'?s date|what time is it|current time|time zone)\b/i.test(lowered)) {
    const dt = getDeviceDateTimeSummary();
    return {
      text: dt.spokenSummary,
      tone: 'calm',
    };
  }

  // Weather request
  const weatherMatch = input.match(/\bweather\s+(?:in|for|at)\s+([a-zA-Z\s,'-]{2,60})/i);
  if (weatherMatch) {
    const city = weatherMatch[1].replace(/[?.!]+$/, '').trim();
    return {
      text: `Checking current weather for ${city} via Open-Meteo...`,
      weatherCityQuery: city,
      tone: 'info',
    };
  }
  if (/\b(weather|forecast|temperature outside|is it raining)\b/i.test(lowered)) {
    if (state.aiSettings.weatherCity?.trim()) {
      return {
        text: `Checking current weather for ${state.aiSettings.weatherCity.trim()} via Open-Meteo...`,
        weatherCityQuery: state.aiSettings.weatherCity.trim(),
        tone: 'info',
      };
    }
    return {
      text: 'Which city would you like me to check the weather for? Or tap below to use your device location (only with your permission).',
      askWeatherLocation: true,
      tone: 'info',
    };
  }

  // Up-to-date news / live web facts
  if (/\b(latest news|today'?s news|current price|stock price|who won|breaking news|up-to-date)\b/i.test(lowered)) {
    return {
      text: 'Live web search is not enabled in Local Rule Mode. To check up-to-date facts with source links and dates, connect Gemini Live with Search grounding enabled in Settings → AI Setup (optional and requires your own backend token server).',
      action: { type: 'navigate', route: 'settings', label: 'Open AI Setup in Settings' },
      tone: 'info',
    };
  }

  // Durable Memory: Recall ("What did I say my goals were?")
  if (/\b(what did i say|what are my goals|what do you remember|my memories|show memories|told you earlier)\b/i.test(lowered)) {
    if (!state.memories.enabled) {
      return {
        text: 'Personal memory is currently turned off in Memory Settings, so I am not reading saved memories.',
        action: { type: 'navigate', route: 'memory', label: 'Open Memory Settings' },
        tone: 'info',
      };
    }
    const relevant = retrieveRelevantMemories(state.memories, input, 5);
    const toShow = relevant.length > 0 ? relevant : state.memories.items.slice(0, 5);
    if (toShow.length === 0) {
      return {
        text: 'You have not saved any personal memories yet, so I cannot claim to know your goals until you share and save them. You can add them in Memory Settings or say "Remember that my goal is...".',
        action: { type: 'navigate', route: 'memory', label: 'Open Memory Settings' },
        tone: 'calm',
      };
    }
    const listText = toShow
      .map((m) => `${MEMORY_CATEGORY_LABELS[m.category]}: ${m.content}`)
      .join('; ');
    return {
      text: `Here is what you explicitly saved in Daily Path: ${listText}. You can edit or delete any detail in Memory Settings.`,
      action: { type: 'navigate', route: 'memory', label: 'Open Memory Settings' },
      tone: 'calm',
    };
  }

  // Durable Memory: Forget ("Forget that detail" / "Forget ...")
  if (/\b(forget|erase my memory|delete that detail|stop remembering)\b/i.test(lowered)) {
    const matches = findMatchingMemories(state.memories, input);
    if (matches.length === 0) {
      if (state.memories.items.length === 0) {
        return {
          text: 'You have no saved memories to forget right now.',
          tone: 'calm',
        };
      }
      return {
        text: 'Which saved detail should I forget? Choose one below or manage all memories in Memory Settings.',
        extraActions: state.memories.items.slice(0, 4).map((m) => ({
          type: 'forget-memory' as const,
          memoryId: m.id,
          memoryContent: m.content,
          label: `Forget: “${m.content.slice(0, 40)}”`,
        })),
        action: { type: 'navigate', route: 'memory', label: 'Open Memory Settings' },
        tone: 'info',
      };
    }
    return {
      text: `I found ${matches.length} matching saved ${matches.length === 1 ? 'memory' : 'memories'}. Confirm below to delete it:`,
      extraActions: matches.slice(0, 4).map((m) => ({
        type: 'forget-memory' as const,
        memoryId: m.id,
        memoryContent: m.content,
        label: `Forget: “${m.content.slice(0, 40)}”`,
      })),
      tone: 'info',
    };
  }

  // Durable Memory: Save (ALWAYS asks explicit confirmation, flags sensitive details!)
  const rememberMatch = input.match(/^(?:please\s+)?(?:remember(?: that)?|save to memory:?)\s+(.+)/i);
  if (rememberMatch) {
    const content = rememberMatch[1].trim().replace(/[.]$/, '');
    const category = guessMemoryCategory(content);
    const sensitive = isPotentiallySensitiveMemory(content, category);
    if (!state.memories.enabled) {
      return {
        text: 'Personal memory is currently turned off in Memory Settings. Enable it there first if you want to save durable details.',
        action: { type: 'navigate', route: 'memory', label: 'Open Memory Settings' },
        tone: 'info',
      };
    }
    return {
      text: sensitive
        ? `This looks like a personal or potentially sensitive detail (“${content}”). Should I save it to your local Memory on this device? Nothing is saved until you confirm.`
        : `Would you like me to save “${content}” under ${MEMORY_CATEGORY_LABELS[category]} in your local Memory?`,
      action: {
        type: 'save-memory',
        memoryCategory: category,
        memoryContent: content,
        memorySensitive: sensitive,
        label: sensitive ? 'Yes, save privately on this device' : 'Save memory',
      },
      tone: 'info',
    };
  }

  // Helpful patterns / "Why do I struggle with quests?"
  if (/\b(why do i struggle|pattern|insight|hard to finish|keep skipping|struggle with quests)\b/i.test(lowered)) {
    const patterns = analyzePatterns(state.quests, state.completions, ctx.dateKey);
    if (patterns.length === 0) {
      return {
        text: `I do not have enough recent completion or skip records yet to spot a reliable pattern (as of ${ctx.dateKey}), and I never want to guess or judge. What part has felt hardest lately — timing, energy, or quest size?`,
        tone: 'calm',
      };
    }
    const first = patterns[0];
    return {
      text: `${first.title}. ${first.summary} (${first.uncertaintyNote})`,
      evidenceDates: first.evidenceDates,
      action:
        first.suggestionAction?.type === 'lighter-day'
          ? { type: 'plan-lighter-day', dateKey: ctx.dateKey, label: 'Plan a lighter day' }
          : { type: 'navigate', route: 'progress', label: 'Review Weekly Recap' },
      tone: 'calm',
    };
  }

  // Plan a lighter day
  if (/\b(lighter day|too many quests|overwhelmed|busy day|trim today|simplify today)\b/i.test(lowered)) {
    const uncompleted = ctx.plannedQuests.filter(
      (q) => !ctx.completedToday.some((c) => c.questId === q.id),
    );
    if (uncompleted.length <= 1) {
      return {
        text: `Your day on ${ctx.dateKey} is already light (${uncompleted.length} uncompleted planned quest). Rest is always valid.`,
        action: { type: 'choose-rest' },
        tone: 'warm',
      };
    }
    return {
      text: `You have ${uncompleted.length} uncompleted quests today. Keeping just one small priority (“${uncompleted[0].title}”) and moving the other ${uncompleted.length - 1} to tomorrow creates zero penalty. Tap below to apply, or change nothing.`,
      action: {
        type: 'plan-lighter-day',
        dateKey: ctx.dateKey,
        questId: uncompleted[0].id,
        questTitle: uncompleted[0].title,
        label: `Keep “${uncompleted[0].title}” & move others to tomorrow`,
      },
      tone: 'warm',
    };
  }

  // Missing exercise today
  if (SKIP_EXERCISE_PATTERN.test(lowered)) {
    const doneTitles = ctx.completedToday.map((c) => c.title);
    const doneSentence =
      doneTitles.length > 0
        ? `You completed ${formatTitleList(doneTitles)} today.`
        : 'You have not marked any quests complete yet today, and that carries zero penalty.';
    return {
      text: `One rest day is okay. ${doneSentence} You can rest or choose a gentle activity if you feel like it. Your progress stays saved.`,
      action: { type: 'choose-rest' },
      tone: 'warm',
    };
  }

  // What have I finished?
  if (QUESTION_ABOUT_DONE_PATTERN.test(lowered)) {
    if (ctx.completedToday.length === 0) {
      return {
        text: `You have not finished any quests yet on ${ctx.dateKey}, and that is completely okay. Rest is valid, or you can pick one small step whenever it fits.`,
        action: { type: 'navigate', route: 'today', label: 'Open Today' },
        tone: 'calm',
      };
    }
    const doneTitles = ctx.completedToday.map((c) => c.title);
    const remainingCount = ctx.plannedQuests.filter(
      (q) => !ctx.completedToday.some((c) => c.questId === q.id),
    ).length;
    const nextStep =
      remainingCount > 0
        ? `You have ${remainingCount} other planned ${remainingCount === 1 ? 'quest' : 'quests'} available if you want one, or you can pause here.`
        : 'You can rest or unwind with a hobby whenever you like.';
    return {
      text: `Today (${ctx.dateKey}), you completed ${formatTitleList(doneTitles)}. ${nextStep}`,
      action: { type: 'navigate', route: 'progress', label: 'View Progress' },
      tone: 'calm',
    };
  }

  // Skipped quests check
  if (/\b(what|which|show|list)\b.*\b(skip|skipped)\b/i.test(lowered)) {
    if (ctx.skippedToday.length === 0) {
      return {
        text: `No quests are marked skipped on ${ctx.dateKey}. Skipping never creates a debt or penalty.`,
        tone: 'calm',
      };
    }
    return {
      text: `On ${ctx.dateKey}, you skipped ${formatTitleList(ctx.skippedToday.map((q) => q.title))}. Zero penalty — restore any of them anytime.`,
      action: { type: 'navigate', route: 'today', label: 'Open Today' },
      tone: 'calm',
    };
  }

  // Move / reschedule quest to tomorrow
  if (RESCHEDULE_TOMORROW_PATTERN.test(lowered)) {
    const tomorrowKey = addDays(ctx.dateKey, 1);
    const activePool = state.quests.filter((q) => q.status === 'active');
    const matches = findMatchingQuestsForQuery(activePool, lowered);
    if (matches.length === 0) {
      return {
        text: 'I could not find a matching active quest to move, so nothing was changed. Which quest title should move to tomorrow?',
        action: { type: 'navigate', route: 'quests', label: 'Open Quest Library' },
        tone: 'info',
      };
    }
    if (matches.length > 1) {
      return {
        text: `More than one quest matched, so nothing was moved yet. Choose which one should move to ${tomorrowKey}:`,
        extraActions: matches.slice(0, 4).map((q) => ({
          type: 'reschedule-quest' as const,
          questId: q.id,
          questTitle: q.title,
          dateKey: ctx.dateKey,
          targetDateKey: tomorrowKey,
          label: `Move “${q.title}” to tomorrow`,
        })),
        tone: 'info',
      };
    }
    const target = matches[0];
    return {
      text: `Confirm moving “${target.title}” to tomorrow (${tomorrowKey})? Nothing is moved until you click below.`,
      action: {
        type: 'reschedule-quest',
        questId: target.id,
        questTitle: target.title,
        dateKey: ctx.dateKey,
        targetDateKey: tomorrowKey,
        label: `Move “${target.title}” to ${tomorrowKey}`,
      },
      tone: 'info',
    };
  }

  // Explicit complete quest
  if (EXPLICIT_COMPLETE_PATTERN.test(lowered) && !/\btimer\b/i.test(lowered)) {
    const activePool = state.quests.filter((q) => q.status === 'active');
    const matches = findMatchingQuestsForQuery(activePool, lowered);

    if (matches.length === 0) {
      return {
        text: 'I could not find a matching active quest for that request, so nothing was changed. Tell me the quest title or check Today and Quests.',
        action: { type: 'navigate', route: 'quests', label: 'Open Quest Library' },
        tone: 'info',
      };
    }
    if (matches.length > 1) {
      const candidateTitles = matches.slice(0, 4).map((q) => `“${q.title}”`).join(', ');
      return {
        text: `I found more than one matching quest, so I did not change anything yet: ${candidateTitles}. Which one would you like to mark done?`,
        extraActions: matches.slice(0, 4).map((q) => ({
          type: 'complete-quest' as const,
          questId: q.id,
          questTitle: q.title,
          dateKey: ctx.dateKey,
        })),
        tone: 'info',
      };
    }
    const target = matches[0];
    const alreadyDone = Boolean(
      getActiveCompletionForQuestOnDate(state.completions, target.id, ctx.dateKey),
    );
    if (alreadyDone) {
      return {
        text: `“${target.title}” is already marked complete on ${ctx.dateKey}. No duplicate XP was added.`,
        action: {
          type: 'undo-quest',
          questId: target.id,
          questTitle: target.title,
          dateKey: ctx.dateKey,
        },
        tone: 'calm',
      };
    }
    return {
      text: `Done — I marked “${target.title}” complete for ${ctx.dateKey}. You can undo this anytime right below.`,
      autoCompleteQuestId: target.id,
      action: {
        type: 'undo-quest',
        questId: target.id,
        questTitle: target.title,
        dateKey: ctx.dateKey,
      },
      tone: 'warm',
    };
  }

  // Undo last completion
  if (/\bundo\b/i.test(lowered)) {
    const latest = ctx.completedToday[ctx.completedToday.length - 1];
    if (!latest) {
      return {
        text: `There are no completed quests on ${ctx.dateKey} to undo.`,
        tone: 'calm',
      };
    }
    return {
      text: `Tap below to undo “${latest.title}” from ${ctx.dateKey}. That will cleanly reverse its completion and any XP awarded.`,
      action: {
        type: 'undo-quest',
        questId: latest.questId,
        questTitle: latest.title,
        dateKey: ctx.dateKey,
      },
      tone: 'calm',
    };
  }

  // Rest choice
  if (/\b(rest|tired|exhausted|break day|take it easy)\b/i.test(lowered)) {
    const doneNote =
      ctx.completedToday.length > 0
        ? ` You already completed ${formatTitleList(ctx.completedToday.map((c) => c.title))} today.`
        : '';
    return {
      text: `Rest is a valid choice and counts equally with study or movement.${doneNote} Tap below if you want to log a rest choice for ${ctx.dateKey}.`,
      action: { type: 'choose-rest' },
      tone: 'warm',
    };
  }

  // Timer controls
  if (/\b(stop for today|done studying|finish studying for today)\b/i.test(lowered)) {
    return {
      text: 'Okay, I can stop your focus timer for today. Rest well and pick things up whenever you feel ready.',
      action: { type: 'timer-stop-today' },
      tone: 'calm',
    };
  }
  if (/\b(pause timer|pause focus|pause study)\b/i.test(lowered)) {
    return {
      text: 'Paused your focus timer. Paused minutes never invent extra elapsed work.',
      action: { type: 'timer-pause' },
      tone: 'calm',
    };
  }
  if (/\b(start timer|start focus|focus timer|study timer|pomodoro)\b/i.test(lowered)) {
    return {
      text: `Ready to start a ${state.timer.focusMinutes}-minute focus timer. It will ask you to confirm before saving when it finishes.`,
      action: { type: 'timer-start' },
      tone: 'calm',
    };
  }

  // Today / planned summary
  if (/\b(today|plan|left|remaining|what('s| is) on|suggest|quests? for today|show today)\b/i.test(lowered)) {
    const preferredIds =
      state.meta.todaySwapIds?.dateKey === ctx.dateKey ? state.meta.todaySwapIds.questIds : undefined;
    const suggested = getSuggestedQuestsForToday(state.quests, state.completions, ctx.dateKey, {
      maxCount: 3,
      preferredIds,
    });
    if (suggested.length === 0) {
      return {
        text: `You have an open day on ${ctx.dateKey} with no active quests queued. Rest is a valid choice.`,
        action: { type: 'navigate', route: 'today', label: 'Open Today' },
        tone: 'calm',
      };
    }
    const listText = suggested
      .map((q) => {
        const done = Boolean(getActiveCompletionForQuestOnDate(state.completions, q.id, ctx.dateKey));
        return `${q.title}${done ? ' (done)' : ''}`;
      })
      .join(', ');
    const namePrefix = ctx.displayName ? `${ctx.displayName}, f` : 'F';
    const doneSummary =
      ctx.completedToday.length > 0
        ? ` You have finished ${ctx.completedToday.length} ${ctx.completedToday.length === 1 ? 'quest' : 'quests'} so far.`
        : '';
    return {
      text: `${namePrefix}or ${ctx.dateKey}, your suggestions are: ${listText}.${doneSummary} Choose only what fits — skipping or resting carries zero penalty.`,
      action: { type: 'navigate', route: 'today', label: 'Open Today' },
      tone: 'calm',
    };
  }

  // Food ideas (egg-free & respecting dairy/exclusions)
  if (/\b(food|eat|meal|snack|lunch|dinner|breakfast|hungry|vegetarian|vegan|protein|iron|b12|calcium)\b/i.test(lowered)) {
    const meals = filterMealIdeas(MEAL_IDEAS, {
      dairyPreference: ctx.dairyPreference,
      exclusions: state.preferences.allergiesAndDislikes,
    });
    const modeLabel =
      ctx.dairyPreference === 'plant-based' ? 'egg-free and dairy-free' : 'egg-free vegetarian';
    if (meals.length === 0) {
      return {
        text: `All starter ideas are currently hidden by your exclusions in ${modeLabel} mode. Open Food Ideas to adjust exclusions.`,
        action: { type: 'navigate', route: 'food', label: 'Open Food Ideas' },
        tone: 'info',
      };
    }
    const sample = meals.slice(0, 3).map((m) => m.title).join('; ');
    return {
      text: `Here are a few ${modeLabel} ideas matching your preferences: ${sample}. No calorie counting or meal scoring.`,
      action: { type: 'navigate', route: 'food', label: 'Open Food Ideas' },
      tone: 'calm',
    };
  }

  // Spiritual / reflection
  if (/\b(breath|ground|calm|stress|pause|meditat|prayer|reflect|journal|meaning|purpose|values)\b/i.test(lowered)) {
    const tradition = state.preferences.chosenTradition?.trim();
    const wording =
      state.preferences.languageMode === 'personal'
        ? tradition
          ? `Take a quiet, unforced pause in your chosen ${tradition} tradition — or keep your eyes open and rest peacefully. I never claim spiritual authority; take what feels meaningful to you.`
          : 'Take one gentle, unforced breath or quiet moment in whatever way feels personally meaningful to you. Eyes-open grounding works well too — stop anytime if uncomfortable.'
        : 'Keep your eyes open if you like, notice your feet resting on the floor, and name three things you can see nearby. Stop anytime if it feels uncomfortable.';
    return {
      text: wording,
      action: { type: 'navigate', route: 'reflect', label: 'Open Reflection' },
      tone: 'calm',
    };
  }

  // Murim manuals
  if (/\b(manual|manuals|library|scroll|handbook|guide)\b/i.test(lowered)) {
    return {
      text: 'The Manual Library holds original gentle guides like the Study Scholar’s Manual and Rest & Recovery Guide — separating fictional lore from calm real-world tips.',
      action: { type: 'navigate', route: 'manuals', label: 'Open Manuals Library' },
      tone: 'calm',
    };
  }

  // Navigation shortcuts
  if (/\b(wallpaper|gallery|background|temple|forest|sky)\b/i.test(lowered)) {
    return {
      text: 'Opening your Character Wallpaper Gallery lets you upload art you have permission to use, favorite scenes, rotate favorites, and set separate Dashboard and Rose backgrounds.',
      action: { type: 'navigate', route: 'gallery', label: 'Open Wallpaper Gallery' },
      tone: 'calm',
    };
  }
  if (/\b(manhwa|comic|hobby|hobbies|game|music|fun)\b/i.test(lowered)) {
    return {
      text: 'Leisure is valid even when no study or exercise quest is done. Your manual hobby shelf is one tap away.',
      action: { type: 'navigate', route: 'hobbies', label: 'Open Hobbies' },
      tone: 'calm',
    };
  }
  if (/\b(move|walk|stretch|calisthenics|exercise|mobility)\b/i.test(lowered)) {
    return {
      text: 'Choose gentle, comfortable movement only when it feels good — seated, standing, or a rest day are all welcome.',
      action: { type: 'navigate', route: 'movement', label: 'Open Movement' },
      tone: 'calm',
    };
  }
  if (/\b(skin|cleans|moistur|sunscreen|mirror)\b/i.test(lowered)) {
    return {
      text: 'Natural skin variation and pores are completely normal. I can open your private skin check-in and gentle care basics.',
      action: { type: 'navigate', route: 'skin', label: 'Open Skin Care' },
      tone: 'calm',
    };
  }
  if (/\b(calendar|week|schedule)\b/i.test(lowered)) {
    return {
      text: 'Your calendar shows planned and completed days neutrally — empty days never create debt.',
      action: { type: 'navigate', route: 'calendar', label: 'Open Calendar' },
      tone: 'calm',
    };
  }
  if (/\b(progress|recap|badge|level|rank|xp)\b/i.test(lowered)) {
    return {
      text: 'Your fictional rank and progress stay neutral, and you can turn gamification off anytime.',
      action: { type: 'navigate', route: 'progress', label: 'Open Progress' },
      tone: 'calm',
    };
  }
  if (/\b(study|reading|book|homework)\b/i.test(lowered)) {
    return {
      text: 'I can open Study & Reading for your focus timer, small tasks, or unmeasured reading list.',
      action: { type: 'navigate', route: 'study', label: 'Open Study' },
      tone: 'calm',
    };
  }
  if (/\b(quest)\b/i.test(lowered)) {
    return {
      text: 'You can filter, edit, pause, or add personal quests in your Quest Library.',
      action: { type: 'navigate', route: 'quests', label: 'Open Quests' },
      tone: 'calm',
    };
  }
  if (/\b(resource|source|nhs|aad)\b/i.test(lowered)) {
    return {
      text: 'Our trusted resources stay saved with offline summaries, and external links open only when you click them.',
      action: { type: 'navigate', route: 'resources', label: 'Open Resources' },
      tone: 'info',
    };
  }
  if (/\b(setting|theme|privacy|export|import|backup|voice|memory)\b/i.test(lowered)) {
    return {
      text: 'You can manage themes, wallpapers, memory, AI setup, backups, or data deletion in Settings.',
      action: { type: 'navigate', route: 'settings', label: 'Open Settings' },
      tone: 'calm',
    };
  }

  return {
    text: `I am Rose in Local Rule Mode (offline). Try "How am I doing today?", "Move my reading quest to tomorrow", "Change to Murim Sanctuary", "Open my wallpaper gallery", "Give me a short quiz", or "Search Google for...". Enable Gemini AI in Settings for open conversation.`,
    tone: 'calm',
  };
}

export const VOICE_QUICK_PROMPTS = [
  "Show me today's tutorial",
  'How do I do cat-cow comfortably?',
  'What can I do instead if my neck feels sore?',
  'What did I complete this week?',
  'Can I make today a rest day?',
  'Open 30-day journal',
  'Which AI mode is active?',
  'Show my saved activities',
  'What is the weather today?',
] as const;
