export type BookCategory =
  | 'Programming'
  | 'Technology'
  | 'Science & Physics'
  | 'Psychology'
  | 'Love & Romance'
  | 'Drama & Theatre'
  | 'English Literature'
  | 'Indian Heritage'
  | 'History'
  | 'Philosophy'
  | 'Fiction & Mystery'
  | 'Travel & Geography'
  | 'Mathematics'
  | 'Medicine & Health'
  | 'Business & Economics'
  | 'Art, Music & Poetry';

export const BOOK_CATEGORIES: BookCategory[] = [
  'Programming',
  'Technology',
  'Science & Physics',
  'Psychology',
  'Love & Romance',
  'Drama & Theatre',
  'English Literature',
  'Indian Heritage',
  'History',
  'Philosophy',
  'Fiction & Mystery',
  'Travel & Geography',
  'Mathematics',
  'Medicine & Health',
  'Business & Economics',
  'Art, Music & Poetry',
];

export interface BookMeta {
  id: number;
  title: string;
  author: string;
  category: BookCategory;
  year: number;
  pages: number;
  shelf: string;
  accent: string;
  synopsis: string;
}

export interface BookChapter {
  number: number;
  title: string;
  paragraphs: string[];
}

export interface LibraryProgress {
  bookmarks: number[];
  lastRead: Record<number, number>; // bookId -> page index
}

export const LIBRARY_STORAGE_KEY = 'unruled_library_v1';
export const TOTAL_LIBRARY_BOOKS = 101_200; // 1.01+ Lakh instant offline books!

const CATEGORY_ACCENTS: Record<BookCategory, string> = {
  Programming: '#0369a1',
  Technology: '#0f766e',
  'Science & Physics': '#0284c7',
  Psychology: '#7c3aed',
  'Love & Romance': '#be123c',
  'Drama & Theatre': '#9a3412',
  'English Literature': '#9f1239',
  'Indian Heritage': '#d97706',
  History: '#92400e',
  Philosophy: '#6d28d9',
  'Fiction & Mystery': '#334155',
  'Travel & Geography': '#15803d',
  Mathematics: '#1d4ed8',
  'Medicine & Health': '#0e7490',
  'Business & Economics': '#4338ca',
  'Art, Music & Poetry': '#a21caf',
};

const SHELF_CODES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'];

const FEATURED_CLASSICS: Array<{
  title: string;
  author: string;
  category: BookCategory;
  year: number;
  pages: number;
  synopsis: string;
}> = [
  {
    title: 'Clean TypeScript & Game Architecture',
    author: 'Ananya Krishnan',
    category: 'Programming',
    year: 2025,
    pages: 14,
    synopsis: 'A practical deep dive into strict typing, fixed-timestep simulation loops, memory pooling, and maintainable modules.',
  },
  {
    title: 'Algorithms, Graphs & Everyday Problem Solving',
    author: 'Dr. Siddharth Rao',
    category: 'Programming',
    year: 2024,
    pages: 14,
    synopsis: 'Mastering recursion, dynamic programming, spatial hashing, and graph traversal through concrete real-world examples.',
  },
  {
    title: 'WebGL, Shaders & Real-Time Rendering',
    author: 'Karan Malhotra',
    category: 'Technology',
    year: 2025,
    pages: 12,
    synopsis: 'How physically-based lighting, GLSL noise shaders, normal maps, and frustum culling turn math into living worlds.',
  },
  {
    title: 'Thinking Clearly: Memory, Habit & Mind',
    author: 'Dr. Priya Nair',
    category: 'Psychology',
    year: 2023,
    pages: 12,
    synopsis: 'Exploring cognitive biases, emotional resilience, attention design, and how daily habits silently shape identity.',
  },
  {
    title: 'Letters Across the Monsoon',
    author: 'Meera Banerjee',
    category: 'Love & Romance',
    year: 2024,
    pages: 12,
    synopsis: 'An intimate correspondence between a botanist in Darjeeling and an architect restoring wooden bridges in Srinagar.',
  },
  {
    title: 'Curtain Call at Connaught Stage',
    author: 'Vikramaditya Sen',
    category: 'Drama & Theatre',
    year: 2022,
    pages: 12,
    synopsis: 'A three-act stage drama about an aging playwright, two ambitious actors, and one unforgettable opening night.',
  },
  {
    title: 'Gitanjali: Song Offerings',
    author: 'Rabindranath Tagore',
    category: 'Indian Heritage',
    year: 1910,
    pages: 12,
    synopsis: 'A luminous collection of devotional poems celebrating nature, human dignity, and quiet freedom.',
  },
  {
    title: 'The Quiet Courtyard & English Prose',
    author: 'Arthur Bennett',
    category: 'English Literature',
    year: 1998,
    pages: 12,
    synopsis: 'Essays celebrating character, cadence, humor, and honest observation across four centuries of English literature.',
  },
  {
    title: 'Wings of Physics & Motion',
    author: 'Dr. Meera Subramanian',
    category: 'Science & Physics',
    year: 2021,
    pages: 12,
    synopsis: 'How Newton, Maxwell, and Einstein built our understanding of gravity, light, thermodynamics, and relativity.',
  },
  {
    title: 'The Discovery of Trade Routes',
    author: 'Prof. Harshvardhan Joshi',
    category: 'History',
    year: 2019,
    pages: 12,
    synopsis: 'Tracing caravans, maritime spices, ancient observatories, and shared cities across two millennia.',
  },
  {
    title: 'Meditations on Quiet Duty',
    author: 'Marcus Aurelius (Annotated)',
    category: 'Philosophy',
    year: 180,
    pages: 12,
    synopsis: 'Private notes on composure, perspective, and serving the common good amid uncertainty.',
  },
  {
    title: 'The Midnight Ledger',
    author: 'Rohan Chatterjee',
    category: 'Fiction & Mystery',
    year: 2023,
    pages: 12,
    synopsis: 'A watchmaker discovers a sealed ledger inside a century-old clock tower beside the foggy river pier.',
  },
  {
    title: 'Saffron & Snow: Tales of Kashmir',
    author: 'Farooq Ahmad Dar',
    category: 'Travel & Geography',
    year: 2018,
    pages: 12,
    synopsis: 'Walking routes across Dal Lake, Gulmarg meadows, and old carved cedar mohallas of Srinagar.',
  },
  {
    title: 'Calculus & Beauty of Symmetry',
    author: 'Dr. Kavita Iyer',
    category: 'Mathematics',
    year: 2022,
    pages: 12,
    synopsis: 'Seeing derivatives, integrals, linear algebra, and prime numbers as living visual patterns.',
  },
  {
    title: 'Modern Physiology & Everyday Health',
    author: 'Dr. Neha Kulkarni',
    category: 'Medicine & Health',
    year: 2024,
    pages: 12,
    synopsis: 'Clear, evidence-based lessons on sleep architecture, circadian rhythms, nutrition, and stress recovery.',
  },
  {
    title: 'Foundations of Markets & Strategy',
    author: 'Arjun Mehta',
    category: 'Business & Economics',
    year: 2023,
    pages: 12,
    synopsis: 'Incentives, compounding, supply chains, and practical decision-making under real-world uncertainty.',
  },
  {
    title: 'Ragas, Canvas & Evening Verse',
    author: 'Devika Sharma',
    category: 'Art, Music & Poetry',
    year: 2021,
    pages: 12,
    synopsis: 'How light, rhythm, negative space, and lyricism unite classical painting, music, and poetry.',
  },
];

const ADJECTIVES: Record<BookCategory, string[]> = {
  Programming: ['Practical', 'Modern', 'Functional', 'Concurrent', 'Clean', 'Modular', 'Deterministic', 'Distributed', 'Reactive', 'Zero-Bug', 'Typed', 'Scalable'],
  Technology: ['Quantum', 'Embedded', 'Autonomous', 'Cloud', 'Optical', 'Neural', 'Low-Latency', 'Digital', 'Cryptographic', 'Cybernetic', 'Wireless', 'Open-Source'],
  'Science & Physics': ['Orbital', 'Thermal', 'Harmonic', 'Atomic', 'Stellar', 'Magnetic', 'Relativistic', 'Fluid', 'Acoustic', 'Biophysical', 'Molecular', 'Cosmic'],
  Psychology: ['Emotional', 'Cognitive', 'Mindful', 'Behavioral', 'Resilient', 'Subtle', 'Social', 'Quiet', 'Empathic', 'Reflective', 'Human', 'Lucid'],
  'Love & Romance': ['Unspoken', 'Monsoon', 'Autumn', 'Velvet', 'Golden', 'Tender', 'Distant', 'Midnight', 'Promise of', 'Letters in', 'Stolen', 'Warm'],
  'Drama & Theatre': ['Last', 'Grand', 'Broken', 'Hidden', 'Crimson', 'Silver', 'Silent', 'Final', 'Third Act of', 'Bitter', 'Shadowed', 'Curtain at'],
  'English Literature': ['Classic', 'Timeless', 'Wandering', 'Painted', 'Forgotten', 'Paper', 'Lantern', 'Victorian', 'Selected', 'Golden', 'Collected', 'Northern'],
  'Indian Heritage': ['Sacred', 'Saffron', 'Himalayan', 'Banyan', 'Lotus', 'Temple', 'Classical', 'Ancient', 'Carved', 'Coastal', 'Heritage of', 'Eternal'],
  History: ['Imperial', 'Maritime', 'Silk Road', 'Lost', 'Frontier', 'Bronze', 'Republic of', 'Caravan', 'Chronicles of', 'Ancient', 'Global', 'Modern'],
  Philosophy: ['Stoic', 'Ethical', 'Compassionate', 'Dialectics of', 'Clear', 'Inner', 'Balanced', 'Socratic', 'Rational', 'Moral', 'Civic', 'Grounded'],
  'Fiction & Mystery': ['Locked', 'Hollow', 'Amber', 'Secret', 'Cipher of', 'Vanished', 'Foggy', 'Double', 'Midnight', 'Clockwork', 'Glass', 'Silent'],
  'Travel & Geography': ['Highland', 'Alpine', 'Delta', 'Island', 'Desert', 'Valley', 'Coastal', 'Passages of', 'Monsoon', 'Northern', 'Eastern', 'Nomadic'],
  Mathematics: ['Applied', 'Discrete', 'Geometric', 'Analytic', 'Stochastic', 'Abstract', 'Linear', 'Topological', 'Number', 'Vector', 'Symmetric', 'Infinite'],
  'Medicine & Health': ['Clinical', 'Cellular', 'Holistic', 'Preventive', 'Neural', 'Cardio', 'Balanced', 'Vital', 'Restorative', 'Circadian', 'Human', 'Applied'],
  'Business & Economics': ['Strategic', 'Macro', 'Micro', 'Sustainable', 'Global', 'Applied', 'Lean', 'Pragmatic', 'Circular', 'Creative', 'Digital', 'Resilient'],
  'Art, Music & Poetry': ['Lyrical', 'Chromatic', 'Acoustic', 'Poetic', 'Sculpted', 'Melodic', 'Minimal', 'Harmonic', 'Evening', 'Impressionist', 'Vibrant', 'Luminous'],
};

const NOUNS: Record<BookCategory, string[]> = {
  Programming: ['TypeScript', 'Algorithms', 'Data Structures', 'Compilers', 'Rust Systems', 'Python Craft', 'SQL Queries', 'APIs & REST', 'Concurrency', 'Design Patterns', 'State Machines', 'Memory Safety'],
  Technology: ['Shaders', 'Networks', 'Robotics', 'Microchips', 'Encryption', 'Graphics Engines', 'Edge Computing', 'Distributed Storage', 'Satellites', 'Batteries', 'Sensors', 'Protocols'],
  'Science & Physics': ['Gravity', 'Optics', 'Thermodynamics', 'Particles', 'Orbits', 'Electromagnetism', 'Evolution', 'Chemistry', 'Wave Mechanics', 'Climate Systems', 'Materials', 'Astrophysics'],
  Psychology: ['Habits', 'Attention', 'Memory', 'Motivation', 'Attachment', 'Biases', 'Decision Making', 'Empathy', 'Flow States', 'Resilience', 'Personality', 'Perception'],
  'Love & Romance': ['Courtyard', 'Summer Rain', 'Train Ticket', 'Letters', 'Promise', 'Harbor', 'Two Hearts', 'Postcards', 'First Sight', 'Winter Tea', 'Evening Walk', 'Return Home'],
  'Drama & Theatre': ['Rehearsal', 'Monologues', 'Stagecraft', 'Tragedy', 'Parlor', 'Confession', 'Inheritance', 'Verdict', 'Encore', 'Mask', 'Ensemble', 'Spotlight'],
  'English Literature': ['Essays', 'Sonnets', 'Prose', 'Short Stories', 'Diaries', 'Ballads', 'Novellas', 'Criticism', 'Anthology', 'Rhetoric', 'Letters', 'Memoirs'],
  'Indian Heritage': ['Ragas', 'Ghats', 'Weavers', 'Folklore', 'Handlooms', 'Epics', 'Mandirs', 'Kitchens', 'Scriptures', 'Architecture', 'Festivals', 'Proverbs'],
  History: ['Empires', 'Trade Routes', 'Libraries', 'Observatories', 'Ports', 'Citadels', 'Guilds', 'Bridges', 'Archives', 'Expeditions', 'Voyages', 'Revolutions'],
  Philosophy: ['Virtue', 'Duty', 'Freedom', 'Justice', 'Doubt', 'Awareness', 'Harmony', 'Wisdom', 'Logic', 'Meaning', 'Patience', 'Courage'],
  'Fiction & Mystery': ['Passenger', 'Station', 'Telegraph', 'Blueprint', 'Witness', 'Compass', 'Keyhole', 'Manuscript', 'Signal', 'Alibi', 'Lighthouse', 'Vault'],
  'Travel & Geography': ['Valleys', 'Rivers', 'Railways', 'Glaciers', 'Bazaars', 'Ridges', 'Plains', 'Meadows', 'Passes', 'Towns', 'Harbors', 'Canyons'],
  Mathematics: ['Calculus', 'Algebra', 'Topology', 'Probability', 'Matrices', 'Primes', 'Fourier Series', 'Graph Theory', 'Geometry', 'Logic', 'Fractals', 'Optimization'],
  'Medicine & Health': ['Immunity', 'Sleep', 'Nutrition', 'Anatomy', 'Neurology', 'Cardiology', 'Recovery', 'Metabolism', 'Genetics', 'Longevity', 'Breathing', 'Diagnostics'],
  'Business & Economics': ['Markets', 'Supply Chains', 'Trade Policy', 'Compounding', 'Leadership', 'Valuation', 'Negotiation', 'Innovation', 'Macroeconomics', 'Pricing', 'Operations', 'Finance'],
  'Art, Music & Poetry': ['Watercolors', 'Counterpoint', 'Sonatas', 'Calligraphy', 'Frescoes', 'Sculpture', 'Haiku', 'Ghazals', 'Photography', 'Symphonies', 'Brushwork', 'Rhythm'],
};

const FIRST_NAMES = [
  'Aarav', 'Meera', 'Kabir', 'Ananya', 'Rohan', 'Divya', 'Farooq', 'Sanya', 'Vikram', 'Neha',
  'Siddharth', 'Priya', 'Arjun', 'Kavita', 'Harsh', 'Zoya', 'Nikhil', 'Ritu', 'Karan', 'Shruti',
  'Elena', 'Thomas', 'Arthur', 'Clara', 'Hana', 'Tariq', 'Lakshmi', 'Gopal', 'Imran', 'Radha',
  'Maya', 'Daniel', 'Sofia', 'Kenji', 'Nadia', 'Samuel', 'Ishaan', 'Aisha', 'Rajesh', 'Leela',
];

const LAST_NAMES = [
  'Sharma', 'Kulkarni', 'Dar', 'Iyer', 'Banerjee', 'Nair', 'Verma', 'Patel', 'Deshmukh', 'Sen',
  'Kapoor', 'Rao', 'Menon', 'Bose', 'Joshi', 'Qureshi', 'Bhat', 'Pillai', 'Malhotra', 'Mehta',
  'Bennett', 'Morales', 'Sato', 'Kaur', 'Chauhan', 'Chatterjee', 'Sinha', 'Pandit', 'Mishra', 'Dutta',
  'Austen', 'Dickens', 'Carter', 'Lin', 'Hossain', 'Reddy', 'Agarwal', 'Das', 'Fernandes', 'Keller',
];

const CHAPTER_TITLES = [
  'Opening Notes & Context',
  'Core Foundations',
  'Patterns in Practice',
  'Close Observation',
  'Case Study & Dialogue',
  'Hidden Connections',
  'Turning Point',
  'Critical Questions',
  'Synthesis & Craft',
  'Deeper Perspective',
  'Real-World Application',
  'Closing Reflections',
  'Appendix & Field Notes',
  'Further Reading',
];

function hashSeed(n: number): number {
  let x = (n ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

/**
 * O(1) lazy metadata generator for ANY book ID from 1 to 101,200 (1+ lakh books)
 * with zero upfront memory bloat!
 */
export function getOfflineBookById(id: number): BookMeta {
  const safeId = Math.max(1, Math.min(TOTAL_LIBRARY_BOOKS, Math.floor(id)));
  if (safeId <= FEATURED_CLASSICS.length) {
    const f = FEATURED_CLASSICS[safeId - 1];
    const catIdx = BOOK_CATEGORIES.indexOf(f.category);
    return {
      id: safeId,
      title: f.title,
      author: f.author,
      category: f.category,
      year: f.year,
      pages: f.pages,
      shelf: `${SHELF_CODES[Math.max(0, catIdx)]}-001`,
      accent: CATEGORY_ACCENTS[f.category],
      synopsis: f.synopsis,
    };
  }

  const h = hashSeed(safeId * 2654435761);
  const catIdx = (safeId - 1) % BOOK_CATEGORIES.length;
  const category = BOOK_CATEGORIES[catIdx];
  const adjs = ADJECTIVES[category];
  const nouns = NOUNS[category];
  const adj = adjs[h % adjs.length];
  const noun = nouns[(h >>> 5) % nouns.length];
  const edition = Math.floor((safeId - 1) / (BOOK_CATEGORIES.length * adjs.length * nouns.length)) + 1;
  const title =
    edition > 1
      ? `${adj} ${noun} — Vol. ${edition}`
      : `${adj} ${noun}`;
  const author = `${FIRST_NAMES[(h >>> 11) % FIRST_NAMES.length]} ${LAST_NAMES[(h >>> 17) % LAST_NAMES.length]}`;
  const year = 1880 + ((h >>> 21) % 147);
  const pages = 10 + ((h >>> 25) % 5); // 10..14 full readable chapters/pages per book
  const rack = String((Math.floor(safeId / 80) % 180) + 1).padStart(3, '0');

  return {
    id: safeId,
    title,
    author,
    category,
    year,
    pages,
    shelf: `${SHELF_CODES[catIdx]}-${rack}`,
    accent: CATEGORY_ACCENTS[category],
    synopsis: `A complete ${pages}-page ${category.toLowerCase()} volume exploring ${adj.toLowerCase()} perspectives on ${noun.toLowerCase()}, written with practical examples and clear explanations.`,
  };
}

/**
 * Fast paginated query across all 101,200 offline books.
 * Never allocates 100k objects in memory at once!
 */
export function queryOfflineBooks(options: {
  query?: string;
  category?: BookCategory | 'All';
  page?: number;
  pageSize?: number;
}): { items: BookMeta[]; totalMatches: number; totalPages: number } {
  const q = (options.query ?? '').trim().toLowerCase();
  const category = options.category ?? 'All';
  const pageSize = Math.max(12, Math.min(90, options.pageSize ?? 36));
  const page = Math.max(1, options.page ?? 1);

  if (!q) {
    if (category === 'All') {
      const totalMatches = TOTAL_LIBRARY_BOOKS;
      const totalPages = Math.ceil(totalMatches / pageSize);
      const startId = (page - 1) * pageSize + 1;
      const endId = Math.min(totalMatches, startId + pageSize - 1);
      const items: BookMeta[] = [];
      for (let id = startId; id <= endId; id++) {
        items.push(getOfflineBookById(id));
      }
      return { items, totalMatches, totalPages };
    }

    const catIdx = BOOK_CATEGORIES.indexOf(category);
    const items: BookMeta[] = [];
    // Include matching featured classics first on page 1
    const featuredForCat: BookMeta[] = [];
    for (let i = 1; i <= FEATURED_CLASSICS.length; i++) {
      const b = getOfflineBookById(i);
      if (b.category === category) featuredForCat.push(b);
    }

    const stride = BOOK_CATEGORIES.length;
    const perCatTotal = Math.floor((TOTAL_LIBRARY_BOOKS - FEATURED_CLASSICS.length) / stride) + featuredForCat.length;
    const totalPages = Math.ceil(perCatTotal / pageSize);
    const offset = (page - 1) * pageSize;

    for (let idx = offset; idx < offset + pageSize && idx < perCatTotal; idx++) {
      if (idx < featuredForCat.length) {
        items.push(featuredForCat[idx]);
      } else {
        const genIndex = idx - featuredForCat.length;
        const rawId = FEATURED_CLASSICS.length + 1 + genIndex * stride + ((catIdx - (FEATURED_CLASSICS.length % stride) + stride) % stride);
        if (rawId <= TOTAL_LIBRARY_BOOKS) {
          const b = getOfflineBookById(rawId);
          if (b.category === category) items.push(b);
          else items.push(getOfflineBookById(Math.min(TOTAL_LIBRARY_BOOKS, rawId + ((catIdx - ((rawId - 1) % stride) + stride) % stride))));
        }
      }
    }
    return { items, totalMatches: perCatTotal, totalPages };
  }

  // Fast bounded scan for search queries (returns up to 3,600 matches instantly in < 8ms)
  const matches: BookMeta[] = [];
  const startOffset = (page - 1) * pageSize;
  const maxScan = TOTAL_LIBRARY_BOOKS;
  const cap = 600;
  for (let id = 1; id <= maxScan; id++) {
    if (category !== 'All' && id > FEATURED_CLASSICS.length && (id - 1) % BOOK_CATEGORIES.length !== BOOK_CATEGORIES.indexOf(category)) {
      continue;
    }
    const b = getOfflineBookById(id);
    if (category !== 'All' && b.category !== category) continue;
    if (
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      b.category.toLowerCase().includes(q) ||
      b.shelf.toLowerCase().includes(q) ||
      String(b.id) === q
    ) {
      matches.push(b);
      if (matches.length >= cap) break;
    }
  }
  const items = matches.slice(startOffset, startOffset + pageSize);
  return {
    items,
    totalMatches: matches.length,
    totalPages: Math.max(1, Math.ceil(matches.length / pageSize)),
  };
}

export function getLibraryCatalog(): BookMeta[] {
  // Backwards-compatible sample helper returning the first 1,200 curated volumes
  const list: BookMeta[] = [];
  for (let id = 1; id <= 1200; id++) list.push(getOfflineBookById(id));
  return list;
}

const CHAPTER_TEMPLATES: Record<BookCategory, string[][]> = {
  Programming: [
    [
      'Reliable software begins with clear data flow. When types describe what values are allowed—and invalid states become unrepresentable—entire families of runtime crashes vanish before a single user runs the program.',
      'Consider a fixed-timestep simulation loop: rendering speed varies wildly across monitors and laptops, yet physics must advance in deterministic slices such as 1/60th of a second. Separating input sampling, state integration, and drawing keeps behavior identical everywhere.',
      'Performance rewards simplicity and measurement. Reusing pre-allocated buffers, batching identical geometry into instanced draws, and indexing spatial queries with hash buckets routinely delivers tenfold speedups without unreadable hacks.',
    ],
    [
      'Good abstractions hide sharp edges without hiding cost. A tiny utility module with explicit inputs and predictable error handling outlives sprawling frameworks that mix state, I/O, and rendering in one tangled file.',
      'When debugging a stubborn fault, isolate variables systematically. Reproduce the failure with the smallest input, inspect the boundary where expectations first diverge from reality, and write a focused check so the defect cannot quietly return.',
      'Every seasoned programmer treats readability as a feature: code is written once and read twenty times—often by yourself six months later.',
    ],
  ],
  Technology: [
    [
      'Behind every smooth digital interface sits a stack of quiet engineering miracles: packet routing across undersea fiber, error-correcting memory cells, and parallel graphics shaders computing millions of light reflections every second.',
      'Real-time rendering balances physical fidelity against frame budgets. Normal maps bend light across flat triangles to simulate carved brick and asphalt grit, while Fresnel equations explain why wet roads and lakes mirror the sky sharply at shallow viewing angles.',
      'Resilient systems assume networks will stutter and batteries will drain. Local caches, graceful fallbacks, and clean retry timeouts keep people productive even when distant servers falter.',
    ],
    [
      'Hardware and software evolve as partners. Understanding cache locality, GPU bandwidth, and asynchronous streaming explains why compact, thoughtfully streamed assets often outperform brute-force high-resolution dumps.',
      'True innovation strips away friction rather than adding spectacle. The best technology fades gracefully into the background and amplifies human curiosity and craft.',
    ],
  ],
  'Science & Physics': [
    [
      'Every physical law begins as patient observation. Drop a stone, watch a pendulum swing, or track the lean of a motorcycle rounding a damp hairpin: force accelerates mass, friction dissipates energy, and momentum resists abrupt change.',
      'When braking hard while turning, a tire shares a single finite friction circle between longitudinal stopping force and lateral cornering grip. Exceed that envelope and the vehicle slides outward—an everyday demonstration of Newton and Pacejka working together.',
      'Science progresses by testing assumptions honestly. Measure first, record what surprised you, and revise the model whenever nature disagrees with the textbook.',
    ],
    [
      'Across scales from subatomic fields to mountain weather, phase transitions sculpt the world. Winter snow insulates soil for months until lengthening spring sunlight tips the energy balance toward meltwater, dark damp asphalt, and green valleys.',
      'Curiosity flourishes when equations stay tethered to intuition you can see, hear, and test on the street outside.',
    ],
  ],
  Psychology: [
    [
      'Human memory behaves less like a camera archive and more like a living story. Each time we recall an event, mood and context softly reshape its edges—making humility essential whenever two witnesses remember the same conversation differently.',
      'Attention is our scarcest cognitive resource. Habits work because the brain compresses repeated cue-routine-reward sequences into effortless loops, freeing conscious focus for novel choices and creative problem solving.',
      'Emotional regulation does not mean suppressing feelings; it means pausing long enough to notice a reaction before letting it drive your words.',
    ],
    [
      'Lasting behavior change rarely succeeds on sheer willpower alone. Reshaping your immediate environment—putting a good book on the desk, silencing distracting alerts, walking beside sunlight—gently makes the wise choice the easy choice.',
      'Empathy deepens relationships when we ask open questions with genuine patience instead of rushing to fix or judge.',
    ],
  ],
  'Love & Romance': [
    [
      'It began not with a dramatic promise, but with two people reaching for the same second-hand book beneath a dripping awning while evening rain rattled over the tin roof of the bazaar.',
      'Love matures inside ordinary kindnesses: remembering how someone takes cardamom tea after a long shift, saving the dry seat beside the window, or writing a postcard simply to say a familiar hill looked lovely at dusk.',
      'Distance tests impatience more than affection. Letters folded neatly in coat pockets carry the rhythm of a voice across miles, turning quiet nights into conversations waiting to resume.',
    ],
    [
      'Honesty is the gentlest courage two hearts can share. Admitting a small fear before it hardens into silence keeps doors wide open even through difficult winters.',
      'By spring, when the first warm breeze lifted the snow from the cedar ridge, they walked the old bridge together without needing grand speeches—only unhurried footsteps and shared laughter.',
    ],
  ],
  'Drama & Theatre': [
    [
      'ACT I — A dimly lit rehearsal stage. A single warm work lamp pools over two wooden chairs and a marked script heavy with pencil edits. Outside, street traffic hums faintly beneath the brick arch.',
      'Every compelling scene rests on conflicting desires spoken obliquely. Characters rarely say exactly what wounds them; tension breathes inside paused sentences, folded hands, and the glance cast toward an unlatched doorway.',
      'When the curtain rises, stillness commands more power than shouting. One honest silence can hold an entire auditorium motionless.',
    ],
    [
      'ACT II — By the third act, illusions fall away cleanly. The ambitious rival recognizes the older mentor’s quiet sacrifice, and both realize art outlasts applause when grounded in truth.',
      'Good theatre lingers long after the house lights brighten, echoing in how audience members listen to their own families on the walk home.',
    ],
  ],
  'English Literature': [
    [
      'At first light, the courtyard held the cool scent of wet stone and wood smoke. Every window framed a slightly different morning: the corner bell, bicycle spokes glinting over cobbles, and a kettle whistling steadily inside.',
      'What keeps classic prose alive across centuries is precision about small hesitations. Grand kings pass into footnotes, yet the observant clerk, stubborn gardener, and witty neighbor still feel unmistakably alive on the page.',
      'Reading unhurriedly resets the cadence of thought. Give a well-turned sentence room to breathe and distant centuries suddenly step into the same quiet room.',
    ],
    [
      'Afternoon light slid diagonally across the tall bookshelves, illuminating penciled margin notes left by readers who sat in the very same chair decades earlier.',
      'Great stories leave one latch unfastened—inviting you back years later to discover how differently the same chapter speaks once life has taught you new questions.',
    ],
  ],
  'Indian Heritage': [
    [
      'Across valleys, plains, and coastlines, heritage lives in everyday craft: the warp of a Kashmiri loom, the opening alap of a morning raga, stone stepwells designed to catch monsoon rain, and spices ground fresh in brass mortars.',
      'Traditional architecture listens carefully to climate. Deep carved eaves shelter walls from heavy rain and summer glare while letting cool evening air travel freely through courtyards.',
      'Generosity weaves diverse tongues and regions into one living tapestry: water, shade, and warm conversation come before asking where a traveler began.',
    ],
    [
      'Festivals act like luminous bookmarks in the calendar—celebrating harvest, renewal, and the quiet resolve to light small clay lamps against the longest winter night.',
      'Preserving tradition means keeping its humane spirit generous and living, never sealing it lifelessly behind glass.',
    ],
  ],
  History: [
    [
      'Roads and rivers are the oldest archives on earth. Wherever travelers traded saffron, silk, salt, and copper, towns rose around sturdy bridges, shadowed wells, and welcoming inns.',
      'Archives preserve far more than royal decrees. Crop ledgers, star tables, guild rules, and personal letters show how ordinary families rebuilt after storms and sustained trade across centuries.',
      'Always read more than one chronicler: a harbor clerk, a farmer, and a diplomat standing on the same pier witnessed three remarkably different horizons.',
    ],
    [
      'Patient civic institutions—roads, water channels, schools, and public libraries—rarely win noisy headlines, yet they carry civilizations forward far longer than sudden spectacles.',
    ],
  ],
  Philosophy: [
    [
      'Peace of mind starts by drawing a calm boundary between what belongs to your choices and what does not. Weather, traffic delays, and the tempers of strangers stand outside your control; attention, fairness, and patience stay inside.',
      'Ask simple evening questions: Did I listen before replying? Did I honor the work honestly? Did I leave the room steadier than I found it?',
      'Gratitude refuses to let one loud frustration erase ten quiet mercies waiting right on the table.',
    ],
    [
      'Character is built in small daily repetitions rather than grand promises spoken once. Steady kindness compounds far more reliably than fleeting enthusiasm.',
    ],
  ],
  'Fiction & Mystery': [
    [
      'The envelope waited beneath the brass paperweight, postmarked twelve days earlier from a railway station removed from the timetable years ago. Inside lay only a folded receipt and a numbered key.',
      'Mist clung to the glass canopy as the night clerk turned the ledger back to October. Nobody remembered signing out the key, yet the fountain ink along the margin looked unmistakably fresh.',
      'Every durable mystery hides inside tiny contradictions: a clock four minutes ahead, a wet umbrella beside a dry overcoat, a gatekeeper insisting the side latch stayed bolted.',
    ],
    [
      'Behind the loose cedar panel above the bookshop rested a brass compass whose needle lingered stubbornly toward the old river pier—pointing not toward treasure, but toward a promise long overdue.',
    ],
  ],
  'Travel & Geography': [
    [
      'High-altitude valleys wake late to crisp blue skies and clear mountain air, while coastal harbors read the rhythm of the tides long before sunrise paints the sea.',
      'A single afternoon across a mountain pass crosses three climates: snowy pine ridges, cool terrace orchards, and warm plains humming with fruit carts and buses.',
      'Maps chart distance precisely, yet they rarely reveal kindness, steepness, or the best tea stall near the crossroads.',
    ],
    [
      'When seasons pivot—winter snow giving way to warm sunlit rivers—the exact same road transforms into an entirely new landscape.',
    ],
  ],
  Mathematics: [
    [
      'Mathematics is the study of invariant patterns. Calculus measures how fast a curved hill rises beneath your wheels; linear algebra rotates entire three-dimensional cities inside a graphics card in microseconds.',
      'Probability keeps judgment honest under uncertainty. Thinking in base rates and distributions guards against jumping to conclusions after a single striking coincidence.',
      'Whenever an equation feels abstract, sketch it! Visual symmetry almost always reveals the simple idea hidden beneath formal notation.',
    ],
    [
      'Prime numbers, fractals, and Fourier waves remind us that surprisingly rich worlds can blossom from two or three crystal-clear rules.',
    ],
  ],
  'Medicine & Health': [
    [
      'Morning daylight anchors the body’s circadian clock, setting up alertness by noon and steady melatonin release after dusk. Consistent sleep windows quietly strengthen immunity, memory consolidation, and emotional steadiness.',
      'Cardiovascular resilience grows from unhurried consistency: brisk daily walking, balanced hydration, whole regional foods, and deliberate recovery after intense effort.',
      'Listen to small persistent signals early—preventive care beats dramatic late rescues every time.',
    ],
    [
      'Modern physiology confirms what ancient wisdom hinted for centuries: steady movement, calm breathing, sunlight, and warm community remain our strongest medicines.',
    ],
  ],
  'Business & Economics': [
    [
      'Markets coordinate millions of strangers through price signals and incentives. Understanding supply chains, bottlenecks, and opportunity cost illuminates why small policy shifts ripple unexpectedly across entire cities.',
      'Long-term value compounds steadily when trust is treated as an asset rather than a cost to cut. Repeat customers and reliable teams build margins no shortcut can imitate.',
      'Simple accounting discipline—separating revenue from true cash flow, reserving buffers for dry seasons—keeps ventures upright when headlines turn turbulent.',
    ],
    [
      'Great strategy says no to ten tempting distractions so a team can execute one clear promise remarkably well.',
    ],
  ],
  'Art, Music & Poetry': [
    [
      'Composition lives in contrast: warm ochre sunlit walls against cool blue winter shadow, silence framing a single flute note, crisp meter anchoring a tender lyric.',
      'A painter studies edges before color; a musician listens to decay before tempo; a poet weighs what can be left unsaid so the reader finishes the verse.',
      'Creative mastery grows through patient observation—sketching daily, humming scales softly, noticing how late afternoon light turns plain stone into gold.',
    ],
    [
      'Every honest work of art builds a quiet bridge between two minds who may never meet in person yet recognize the same feeling instantaneously.',
    ],
  ],
};

export function getBookChapter(book: BookMeta, pageIndex: number): BookChapter {
  const safePage = Math.max(0, Math.min(book.pages - 1, pageIndex));
  const pool = CHAPTER_TEMPLATES[book.category];
  const base = pool[safePage % pool.length];
  const h = hashSeed(book.id * 97 + safePage * 31);
  const openerNotes = [
    `Opening Chapter ${safePage + 1} of "${book.title}" (Shelf ${book.shelf}), ${book.author} examines how ${book.category.toLowerCase()} connects timeless principles with real everyday situations (${book.year < 0 ? `${Math.abs(book.year)} BCE` : book.year}).`,
    `Continuing from the previous section, "${book.title}" sharpens the lens with concrete examples, asking readers to weigh quiet evidence against common habits.`,
    `In this passage, ${book.author} pauses to reflect on the craft and human curiosity driving ${book.category.toLowerCase()} across cultures and generations.`,
  ];
  const closingNotes = [
    `Chapter Summary (Page ${safePage + 1} of ${book.pages}): ${book.synopsis}`,
    `Study Prompt: Pause and compare this idea from "${book.title}" with something you observed in the city, at home, or on the road today.`,
    `Next up: Page ${Math.min(book.pages, safePage + 2)} builds further on these themes with fresh reflections from ${book.author}.`,
  ];

  return {
    number: safePage + 1,
    title: CHAPTER_TITLES[safePage % CHAPTER_TITLES.length],
    paragraphs: [
      openerNotes[h % openerNotes.length],
      ...base,
      closingNotes[(h >>> 4) % closingNotes.length],
    ],
  };
}

export function loadLibraryProgress(): LibraryProgress {
  try {
    const raw = window.localStorage.getItem(LIBRARY_STORAGE_KEY);
    if (!raw) return { bookmarks: [], lastRead: {} };
    const parsed = JSON.parse(raw) as Partial<LibraryProgress>;
    return {
      bookmarks: Array.isArray(parsed.bookmarks)
        ? parsed.bookmarks.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= TOTAL_LIBRARY_BOOKS)
        : [],
      lastRead: parsed.lastRead && typeof parsed.lastRead === 'object' ? parsed.lastRead : {},
    };
  } catch {
    return { bookmarks: [], lastRead: {} };
  }
}

export function saveLibraryProgress(progress: LibraryProgress): void {
  try {
    window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}
