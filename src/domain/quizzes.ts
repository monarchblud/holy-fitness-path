import type {
  QuizDifficulty,
  QuizQuestion,
  QuizzesState,
  QuizTopic,
} from '../types/models';

export const QUIZ_XP_REWARD = 10;

export const QUIZ_TOPIC_META: Record<
  QuizTopic,
  { label: string; description: string; short: string }
> = {
  school: {
    label: 'School Subjects',
    short: 'School',
    description: 'Core math, science, and literature fundamentals.',
  },
  general: {
    label: 'General Knowledge',
    short: 'General',
    description: 'Geography, astronomy, and everyday world literacy.',
  },
  vocabulary: {
    label: 'Vocabulary',
    short: 'Vocab',
    description: 'Clear word meanings and context usage.',
  },
  reading: {
    label: 'Reading Comprehension',
    short: 'Reading',
    description: 'Short passages checking inference and main idea.',
  },
  logic: {
    label: 'Logic & Reasoning',
    short: 'Logic',
    description: 'Calm pattern, deduction, and sequence puzzles.',
  },
  manhwa: {
    label: 'Manhwa Trivia (Optional)',
    short: 'Manhwa',
    description: 'Lighthearted trivia around popular fantasy, murim, and sports series.',
  },
};

export const QUIZ_DIFFICULTY_LABELS: Record<QuizDifficulty, string> = {
  gentle: 'Gentle (Warm-up)',
  steady: 'Steady (Standard)',
  challenge: 'Challenge (Stretch)',
};

export const CURATED_QUIZ_BANK: QuizQuestion[] = [
  // === School Subjects ===
  {
    id: 'sch-1',
    topic: 'school',
    difficulty: 'gentle',
    prompt: 'If 3x + 6 = 21, what is the value of x?',
    choices: ['3', '5', '7', '9'],
    correctIndex: 1,
    explanation: 'Subtract 6 from both sides to get 3x = 15, then divide by 3 to find x = 5.',
    sourceNote: 'Standard algebra rule verified mathematically.',
  },
  {
    id: 'sch-2',
    topic: 'school',
    difficulty: 'gentle',
    prompt: 'Which cell organelle is primarily responsible for producing ATP energy through cellular respiration?',
    choices: ['Ribosome', 'Mitochondrion', 'Golgi apparatus', 'Vacuole'],
    correctIndex: 1,
    explanation: 'Mitochondria convert chemical energy from nutrients into ATP, which cells use for work.',
    sourceNote: 'Standard biology textbook definition.',
  },
  {
    id: 'sch-3',
    topic: 'school',
    difficulty: 'steady',
    prompt: 'In physics, what is the SI unit of electrical resistance?',
    choices: ['Volt', 'Ampere', 'Ohm', 'Watt'],
    correctIndex: 2,
    explanation: 'Electrical resistance is measured in ohms (Ω), defined by Ohm’s law (R = V / I).',
    sourceNote: 'International System of Units (SI).',
  },
  {
    id: 'sch-4',
    topic: 'school',
    difficulty: 'steady',
    prompt: 'What is the chemical symbol for the element potassium?',
    choices: ['P', 'Pt', 'K', 'Po'],
    correctIndex: 2,
    explanation: 'Potassium uses the symbol K from its Neo-Latin name, kalium.',
    sourceNote: 'IUPAC periodic table.',
  },
  {
    id: 'sch-5',
    topic: 'school',
    difficulty: 'challenge',
    prompt: 'In a right triangle with legs of length 6 and 8, what is the length of the hypotenuse?',
    choices: ['9', '10', '12', '14'],
    correctIndex: 1,
    explanation: 'By the Pythagorean theorem, 6² + 8² = 36 + 64 = 100, and √100 = 10.',
    sourceNote: 'Pythagorean theorem (6-8-10 triple).',
  },
  {
    id: 'sch-6',
    topic: 'school',
    difficulty: 'challenge',
    prompt: 'Which literary device is used in "The wind whispered secrets through the cedar trees"?',
    choices: ['Personification', 'Oxymoron', 'Alliteration only', 'Irony'],
    correctIndex: 0,
    explanation: 'Giving human actions (whispering secrets) to a non-human thing (wind) is personification.',
    sourceNote: 'Standard literary terminology.',
  },

  // === General Knowledge ===
  {
    id: 'gen-1',
    topic: 'general',
    difficulty: 'gentle',
    prompt: 'Which planet in our Solar System is known for its prominent ring system visible through small telescopes?',
    choices: ['Mars', 'Venus', 'Saturn', 'Mercury'],
    correctIndex: 2,
    explanation: 'Saturn’s bright rings are made mostly of ice particles and rocky debris.',
    sourceNote: 'NASA Solar System Overview.',
  },
  {
    id: 'gen-2',
    topic: 'general',
    difficulty: 'gentle',
    prompt: 'How many continents are conventionally recognized on Earth in the most common English-language model?',
    choices: ['5', '6', '7', '8'],
    correctIndex: 2,
    explanation: 'The 7-continent model lists Africa, Antarctica, Asia, Australia/Oceania, Europe, North America, and South America.',
    sourceNote: 'Standard geography convention.',
  },
  {
    id: 'gen-3',
    topic: 'general',
    difficulty: 'steady',
    prompt: 'Which ocean is the largest by surface area?',
    choices: ['Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean', 'Pacific Ocean'],
    correctIndex: 3,
    explanation: 'The Pacific Ocean covers roughly a third of Earth’s surface, larger than all land combined.',
    sourceNote: 'NOAA ocean facts.',
  },
  {
    id: 'gen-4',
    topic: 'general',
    difficulty: 'challenge',
    prompt: 'Which gas makes up roughly 78% of Earth’s dry atmosphere?',
    choices: ['Oxygen', 'Nitrogen', 'Argon', 'Carbon dioxide'],
    correctIndex: 1,
    explanation: 'Nitrogen makes up about 78%, oxygen about 21%, and argon plus trace gases account for the rest.',
    sourceNote: 'NASA Earth atmospheric composition.',
  },

  // === Vocabulary ===
  {
    id: 'voc-1',
    topic: 'vocabulary',
    difficulty: 'gentle',
    prompt: 'What is the closest meaning of the word "resilient"?',
    choices: ['Easily broken', 'Able to recover from difficulty', 'Very loud', 'Unchanging forever'],
    correctIndex: 1,
    explanation: 'Resilient describes someone or something able to bounce back or adapt after setbacks.',
    sourceNote: 'Standard English dictionary definition.',
  },
  {
    id: 'voc-2',
    topic: 'vocabulary',
    difficulty: 'gentle',
    prompt: 'Choose the best meaning of "concise".',
    choices: ['Long and repetitive', 'Brief and clear without extra words', 'Difficult to read', 'Uncertain or vague'],
    correctIndex: 1,
    explanation: 'Concise writing or speech expresses much in a few clear words.',
    sourceNote: 'Standard English dictionary definition.',
  },
  {
    id: 'voc-3',
    topic: 'vocabulary',
    difficulty: 'steady',
    prompt: 'What does "pragmatic" mean?',
    choices: ['Guided by practical results rather than pure theory', 'Overly dramatic', 'Refusing all help', 'Fond of ancient poetry'],
    correctIndex: 0,
    explanation: 'A pragmatic approach focuses on what sensibly works in real life.',
    sourceNote: 'Standard English dictionary definition.',
  },
  {
    id: 'voc-4',
    topic: 'vocabulary',
    difficulty: 'challenge',
    prompt: 'What does "ephemeral" describe?',
    choices: ['Lasting forever', 'Very heavy', 'Lasting for a very short time', 'Brightly illuminated'],
    correctIndex: 2,
    explanation: 'Ephemeral things pass quickly — like morning mist or brief autumn blossoms.',
    sourceNote: 'Standard English dictionary definition.',
  },

  // === Reading Comprehension ===
  {
    id: 'rd-1',
    topic: 'reading',
    difficulty: 'gentle',
    passage:
      'Mira planned to finish three chapters in one evening, but after forty minutes her eyes felt tired and she stopped remembering paragraphs. She bookmarked the page, stretched her shoulders, and returned the next afternoon. She finished the chapter in twenty minutes and remembered it clearly.',
    prompt: 'What is the main idea of this passage?',
    choices: [
      'Reading at night is never useful.',
      'Pausing to rest can actually improve focus and recall.',
      'Mira disliked the book she was reading.',
      'Three chapters should always be read at once.',
    ],
    correctIndex: 1,
    explanation: 'Taking a break when tired helped Mira read more efficiently and remember what she read the next day.',
    sourceNote: 'Original comprehension passage.',
  },
  {
    id: 'rd-2',
    topic: 'reading',
    difficulty: 'steady',
    passage:
      'Old libraries were built with thick stone walls and small high windows. Rather than trapping readers in darkness, those windows reduced harsh afternoon glare on paper pages while shielding delicate ink from fading.',
    prompt: 'Why did old libraries often place small windows high on the walls?',
    choices: [
      'To hide books from neighbors',
      'To reduce glare and protect ink from harsh sunlight',
      'To make rooms warmer during summer',
      'Because glass could not be made larger than a book',
    ],
    correctIndex: 1,
    explanation: 'The passage directly states the high windows reduced glare on pages and shielded ink from fading.',
    sourceNote: 'Original comprehension passage.',
  },
  {
    id: 'rd-3',
    topic: 'reading',
    difficulty: 'challenge',
    passage:
      'When teammates argued about the fastest route up the ridge, Elena suggested mapping water stops first. Within five minutes, the debate cooled, because everyone could agree where shade and rest were needed before comparing trail speeds.',
    prompt: 'Which strategy helped resolve the group’s disagreement?',
    choices: [
      'Ignoring everyone’s opinions',
      'Finding shared practical needs before comparing preferences',
      'Choosing the steepest route right away',
      'Canceling the trip permanently',
    ],
    correctIndex: 1,
    explanation: 'Focusing on shared constraints (water, shade, rest) gave the team common ground before debating speed.',
    sourceNote: 'Original comprehension passage.',
  },

  // === Logic & Reasoning ===
  {
    id: 'log-1',
    topic: 'logic',
    difficulty: 'gentle',
    prompt: 'Which number comes next in the sequence: 2, 4, 8, 16, ___?',
    choices: ['24', '28', '30', '32'],
    correctIndex: 3,
    explanation: 'Each term doubles the previous term, so 16 × 2 = 32.',
    sourceNote: 'Geometric sequence verified mathematically.',
  },
  {
    id: 'log-2',
    topic: 'logic',
    difficulty: 'gentle',
    prompt: 'All scholars in the archive carry a brass key. Jun is a scholar in the archive. What must be true?',
    choices: [
      'Jun is the oldest scholar.',
      'Jun carries a brass key.',
      'Everyone with a brass key is named Jun.',
      'No one else owns a key.',
    ],
    correctIndex: 1,
    explanation: 'By deductive logic (modus ponens), belonging to the group means sharing the stated property.',
    sourceNote: 'Standard syllogism.',
  },
  {
    id: 'log-3',
    topic: 'logic',
    difficulty: 'steady',
    prompt: 'If five lanterns take 5 minutes to be lit by five attendants working at the same pace, how long do 10 attendants take to light 10 lanterns?',
    choices: ['1 minute', '5 minutes', '10 minutes', '20 minutes'],
    correctIndex: 1,
    explanation: 'Each attendant lights one lantern in 5 minutes, so 10 attendants working in parallel still take 5 minutes.',
    sourceNote: 'Parallel rate logic puzzle.',
  },
  {
    id: 'log-4',
    topic: 'logic',
    difficulty: 'challenge',
    prompt: 'Which number continues the pattern: 1, 1, 2, 3, 5, 8, ___?',
    choices: ['11', '12', '13', '15'],
    correctIndex: 2,
    explanation: 'This is the Fibonacci sequence: each number equals the sum of the two before it (5 + 8 = 13).',
    sourceNote: 'Fibonacci sequence.',
  },

  // === Optional Manhwa Trivia (well-known general premises, clearly labeled when alternate titles exist) ===
  {
    id: 'man-1',
    topic: 'manhwa',
    difficulty: 'gentle',
    prompt: 'In Solo Leveling, what is the name of the protagonist who begins as an E-rank hunter?',
    choices: ['Sung Jinwoo', 'Han Jiwon', 'Park Hyungseok', 'Seo Jiwoo'],
    correctIndex: 0,
    explanation: 'Sung Jinwoo starts as the weakest E-rank hunter before gaining a unique progression system.',
    sourceNote: 'Well-known premise from Solo Leveling (original web novel & manhwa).',
  },
  {
    id: 'man-2',
    topic: 'manhwa',
    difficulty: 'gentle',
    prompt: 'What is the central setting of the sports manga/series Blue Lock?',
    choices: [
      'A high school archery tournament',
      'A striker training project for Japan’s national football team',
      'An underground martial arts sect',
      'A galactic racing league',
    ],
    correctIndex: 1,
    explanation: 'Blue Lock centers on developing an elite striker for Japan’s football (soccer) program.',
    sourceNote: 'Well-known premise of Blue Lock.',
  },
  {
    id: 'man-3',
    topic: 'manhwa',
    difficulty: 'steady',
    prompt: 'In Eleceed, who is the powerful awakener that temporarily inhabits a chubby cat body and mentors Seo Jiwoo?',
    choices: ['Kayden', 'Jin Runcandel', 'Zhuo Fan', 'Han Jue'],
    correctIndex: 0,
    explanation: 'Kayden Break takes refuge as an orange cat and trains Jiwoo in speed-based abilities.',
    sourceNote: 'Well-known premise from Eleceed (WEBTOON).',
  },
  {
    id: 'man-4',
    topic: 'manhwa',
    difficulty: 'steady',
    prompt: 'Which comedic murim cultivation title follows Han Jue, who prefers staying safely hidden and cultivating quietly for centuries?',
    choices: ['Top Tier Providence', 'Lookism', 'Blue Lock', 'Solo Leveling: Ragnarok'],
    correctIndex: 0,
    explanation: 'Top Tier Providence (Secretly Cultivate for a Thousand Years) centers on Han Jue’s cautious cultivation style.',
    sourceNote: 'Well-known premise; alternate English titles vary across translations.',
  },
  {
    id: 'man-5',
    topic: 'manhwa',
    difficulty: 'challenge',
    prompt: 'In SSS-Class Revival Hunter (also known as SSS-Class Suicide Hunter), what triggers Kim Gong-ja’s regression skill?',
    choices: [
      'Reading a specific scroll',
      'Dying and returning 24 hours earlier',
      'Winning a tower tournament',
      'Opening a sealed potion',
    ],
    correctIndex: 1,
    explanation: 'His signature S-rank skill activates upon death, turning time back 24 hours.',
    sourceNote: 'Well-known premise; alternate English titles noted by fans.',
  },
  {
    id: 'man-6',
    topic: 'manhwa',
    difficulty: 'challenge',
    prompt: 'In Solo Leveling: Ragnarok, who is the main protagonist stepping into the next generation of the story?',
    choices: ['Sung Suho', 'Jin Runcandel', 'Seo Jiwoo', 'Isagi Yoichi'],
    correctIndex: 0,
    explanation: 'Sung Suho, the son of Sung Jinwoo, leads the sequel series Solo Leveling: Ragnarok.',
    sourceNote: 'Well-known premise of Solo Leveling: Ragnarok.',
  },
];

export function createDefaultQuizzesState(): QuizzesState {
  return { sessions: [] };
}

export function selectQuizQuestions(
  topic: QuizTopic,
  difficulty: QuizDifficulty,
  count = 4,
): QuizQuestion[] {
  const inTopic = CURATED_QUIZ_BANK.filter((q) => q.topic === topic);
  const exact = inTopic.filter((q) => q.difficulty === difficulty);
  const rest = inTopic.filter((q) => q.difficulty !== difficulty);
  const pool = [...exact, ...rest];
  return pool.slice(0, Math.min(count, pool.length));
}

export function getQuizXpForDate(sessions: QuizzesState['sessions'], dateKey: string): number {
  return sessions
    .filter((s) => s.dateKey === dateKey)
    .reduce((sum, s) => sum + Math.max(0, s.xpAwarded), 0);
}
