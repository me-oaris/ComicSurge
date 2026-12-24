export interface FormatGuideItem {
  id: string;
  name: string;
  originValue: string;
  country: string;
  artStyle: string;
  readDirection: string;
  tagline: string;
  description: string;
  bestFor: string;
  starterQuery: string;
}

export interface GenreGuideItem {
  name: string;
  shortDesc: string;
  feel: string;
  searchQuery: string;
}

export const FORMAT_GUIDE: FormatGuideItem[] = [
  {
    id: 'manga',
    name: 'Manga',
    originValue: 'Manga',
    country: 'Japan',
    artStyle: 'Black & white ink art',
    readDirection: 'Right to left',
    tagline: 'Expressive storytelling across every genre imaginable.',
    description:
      'Japanese comics traditionally printed in crisp black-and-white with detailed panels and cinematic pacing. They span everything from huge action epics to quiet, deeply emotional character dramas.',
    bestFor: 'Rich worldbuilding, iconic art, and huge genre variety.',
    starterQuery: 'acclaimed manga iconic story memorable characters',
  },
  {
    id: 'manhwa',
    name: 'Manhwa',
    originValue: 'Manhwa',
    country: 'South Korea',
    artStyle: 'Full color digital art',
    readDirection: 'Top to bottom scroll',
    tagline: 'Full-color vertical comics designed for effortless phone reading.',
    description:
      'Korean webtoons built for smooth vertical scrolling. With vibrant full-color panels, clean modern art, and snappy pacing, manhwa is one of the easiest entry points for brand-new readers.',
    bestFor: 'Newcomers, fast-paced fantasy, action, and sweeping romance.',
    starterQuery: 'acclaimed manhwa full color fantasy action compelling story',
  },
  {
    id: 'manhua',
    name: 'Manhua',
    originValue: 'Manhua',
    country: 'China',
    artStyle: 'Full color digital art',
    readDirection: 'Top to bottom scroll',
    tagline: 'Martial arts, ancient mythology, and grand power-up sagas.',
    description:
      'Chinese comics often released in vivid full color. Manhua is famous for wuxia martial arts, immortal cultivation realms, clever protagonists, and sprawling fantasy worlds with rapid progression.',
    bestFor: 'Martial arts fans, mythology, and long zero-to-hero journeys.',
    starterQuery: 'acclaimed manhua martial arts cultivation fantasy action',
  },
  {
    id: 'one-shot',
    name: 'One-Shot',
    originValue: 'One-Shot',
    country: 'Any country',
    artStyle: 'Varies by creator',
    readDirection: 'Single chapter',
    tagline: 'A complete story you can finish in one sitting.',
    description:
      'Self-contained comics told in a single chapter — usually 10 to 20 minutes from start to finish. Great for sampling an author’s style or getting a tight emotional punch without committing to 100+ chapters.',
    bestFor: 'Quick reads, creative twists, and low commitment.',
    starterQuery: 'memorable emotional one-shot complete story',
  },
  {
    id: 'novel',
    name: 'Light Novel',
    originValue: 'Novel',
    country: 'Mostly Japan & Korea',
    artStyle: 'Prose with occasional illustrations',
    readDirection: 'Standard book format',
    tagline: 'The original illustrated novels behind countless hits.',
    description:
      'Fast-paced illustrated books that serve as the source material for many major anime, manga, and manhwa adaptations. Expect deeper inner monologues, fuller lore, and story arcs ahead of the comics.',
    bestFor: 'Deep lore, rich internal thoughts, and getting ahead of adaptations.',
    starterQuery: 'acclaimed light novel fantasy drama engaging characters',
  },
];

export const GENRE_GUIDE: GenreGuideItem[] = [
  {
    name: 'Action',
    shortDesc:
      'High-energy fights, chases, and physical conflict where protagonists push past their limits to protect, survive, or win.',
    feel: 'Fast · Exciting',
    searchQuery: 'exciting action dynamic fights high stakes',
  },
  {
    name: 'Adventure',
    shortDesc:
      'Journeys into uncharted lands, dangerous quests, and discovery of new cultures, ruins, and companions along the way.',
    feel: 'Expansive · Curious',
    searchQuery: 'grand adventure journey exploration discovery',
  },
  {
    name: 'Comedy',
    shortDesc:
      'Built to make you laugh through sharp banter, absurd situations, expressive visual gags, or lovable misfits.',
    feel: 'Light · Fun',
    searchQuery: 'hilarious comedy witty banter lighthearted fun',
  },
  {
    name: 'Drama',
    shortDesc:
      'Character-driven stories centered on real emotions, tough choices, personal growth, and relationships under pressure.',
    feel: 'Emotional · Grounded',
    searchQuery: 'compelling emotional drama deep characters human story',
  },
  {
    name: 'Fantasy',
    shortDesc:
      'Imagined worlds with magic systems, mythical creatures, kingdoms, dungeons, or supernatural rules unlike our own.',
    feel: 'Imaginative · Epic',
    searchQuery: 'immersive fantasy magic worldbuilding kingdoms',
  },
  {
    name: 'Horror',
    shortDesc:
      'Stories crafted to unsettle and scare using dread, monsters, curses, eerie art, and tense survival stakes.',
    feel: 'Tense · Creepy',
    searchQuery: 'chilling horror dread survival eerie mystery',
  },
  {
    name: 'Mystery',
    shortDesc:
      'Puzzles, disappearances, and hidden truths that keep you piecing together clues alongside clever investigators.',
    feel: 'Intriguing · Clever',
    searchQuery: 'gripping mystery investigation clues secrets twist',
  },
  {
    name: 'Psychological',
    shortDesc:
      'Deep dives into the human mind — mind games, manipulation, paranoia, trauma, and morally gray decision-making.',
    feel: 'Intense · Thought-provoking',
    searchQuery: 'psychological mind games strategy moral ambiguity',
  },
  {
    name: 'Romance',
    shortDesc:
      'Heart-fluttering bonds, slow burns, confessions, and relationship chemistry — from sweet fluff to dramatic love triangles.',
    feel: 'Warm · Swoony',
    searchQuery: 'sweet compelling romance chemistry slow burn',
  },
  {
    name: 'Sci-Fi',
    shortDesc:
      'Futuristic tech, cyberpunk cities, space exploration, AI, and "what if" ideas exploring how science reshapes humanity.',
    feel: 'Cerebral · Futuristic',
    searchQuery: 'sci-fi futuristic cyberpunk space artificial intelligence',
  },
  {
    name: 'Slice of Life',
    shortDesc:
      'Relaxed everyday moments — school clubs, cafes, hobbies, friendship, and quiet healing stories with low stress and lots of warmth.',
    feel: 'Cozy · Comforting',
    searchQuery: 'cozy slice of life wholesome everyday relaxing',
  },
  {
    name: 'Sports',
    shortDesc:
      'Rivalries, teamwork, grit, and high-stakes matches across basketball, volleyball, boxing, racing, and even board games.',
    feel: 'Hype · Inspiring',
    searchQuery: 'inspiring sports teamwork rivalry intense matches',
  },
  {
    name: 'Supernatural',
    shortDesc:
      'Ghosts, spirits, curses, and hidden paranormal worlds woven right into modern everyday life.',
    feel: 'Eerie · Uncanny',
    searchQuery: 'supernatural spirits ghosts urban fantasy powers',
  },
  {
    name: 'Thriller',
    shortDesc:
      'Relentless page-turners driven by ticking clocks, deadly stakes, cat-and-mouse chases, and sharp plot twists.',
    feel: 'Gripping · Urgent',
    searchQuery: 'suspenseful thriller high stakes twists survival',
  },
];

export const FORMAT_TOOLTIPS: Record<string, string> = {
  All: 'Show all formats — Manga, Manhwa, Manhua, One-Shots, and Light Novels.',
  Manga: 'Japan · Black & white ink art · Read right to left. Huge variety across every genre.',
  Manhwa: 'South Korea · Full color · Vertical scroll built for phones. Great for newcomers.',
  Manhua: 'China · Full color · Vertical scroll. Known for martial arts, cultivation & fantasy.',
  'One-Shot': 'Single complete chapter you can finish in one sitting (10–20 minutes).',
  Novel: 'Illustrated prose light novels — often the original story behind anime & comics.',
};

export const GENRE_TOOLTIPS: Record<string, string> = Object.fromEntries(
  GENRE_GUIDE.map((item) => [item.name, `${item.feel} — ${item.shortDesc}`])
);
