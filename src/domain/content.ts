// Static guidance content. Written to be age-appropriate, practical and short.
import type { WarmupStep } from './training';

export const POSTURE_ROUTINE: WarmupStep[] = [
  { name: 'Chin tucks', seconds: 45, detail: 'Sit or stand tall. Glide the head straight back (double chin), hold 3 s, release. 8–10 reps.' },
  { name: 'Wall slides', seconds: 60, detail: 'Back, head and arms on the wall. Slide arms up and down slowly without the low back arching. 8 reps.' },
  { name: 'Thoracic open books', seconds: 70, detail: 'Lie on your side, knees bent. Rotate the top arm open toward the floor behind you, follow it with your eyes. 6 per side.' },
  { name: 'Doorway chest stretch', seconds: 60, detail: 'Forearm on a door frame, step through gently until you feel a stretch. 30 s per side. Never painful.' },
  { name: 'Scapular push-ups', seconds: 45, detail: 'Plank or knees. Arms straight; let the chest sink between the shoulder blades, then push the floor away. 10 slow reps.' },
  { name: 'Dead bugs', seconds: 60, detail: 'Low back pressed down. Extend opposite arm and leg slowly. 6 per side.' },
];

export const MORNING_ROUTINE: WarmupStep[] = [
  { name: 'Water', seconds: 20, detail: 'Drink a glass of water.' },
  { name: 'Cleanser', seconds: 60, detail: 'Gentle cleanser, lukewarm water, pat dry. Do not scrub.' },
  { name: 'Moisturizer', seconds: 30, detail: 'A pea-sized amount for the whole face.' },
  { name: 'SPF 30–50', seconds: 30, detail: 'Two finger-lengths for face and neck. Every day, even when cloudy.' },
  { name: 'Brush teeth', seconds: 120, detail: 'Fluoride toothpaste, two full minutes, gentle pressure, all surfaces.' },
  { name: 'Daylight', seconds: 120, detail: 'Get outside or by a bright window for a few minutes. It helps reset your body clock.' },
];

export const WIND_DOWN: string[] = [
  'Phone on the charger outside reach (or across the room).',
  'Lights dimmed. Room cool and dark.',
  'Brush + floss and evening skincare now, not at the last second.',
  'Something calm: reading, stretching, music without video.',
  'If you can\'t sleep after ~20 min, get up, do something calm in dim light, then try again.',
];

export const SLEEP_FACTS: { title: string; body: string }[] = [
  { title: 'Why 8–10 hours', body: 'Teenagers need more sleep than adults. Sleep is when muscle recovers, skin repairs and memory from school consolidates. It also directly affects mood, appetite and acne.' },
  { title: 'Wake time matters most', body: 'A consistent wake time (within about an hour, including weekends) anchors your body clock. Bedtime follows more easily once wake time is stable.' },
  { title: 'Caffeine', body: 'Energy drinks, coffee, black/green tea and cola keep working for 6+ hours. No caffeine after ~14:00. Energy drinks are not recommended for teenagers at all.' },
  { title: 'Light', body: 'Bright light in the morning makes you sleepy earlier at night. Bright screens late at night do the opposite.' },
  { title: 'Why gradual', body: 'Your body clock can only shift a little each day. Moving bedtime several hours earlier overnight usually fails and you end up lying awake. Small steps stick.' },
];

// ---- Voice ----
export const VOICE_PASSAGES: { id: string; title: string; text: string }[] = [
  { id: 'p1', title: 'The workshop', text: 'At the end of the street there was a small workshop with a blue door. Every morning the owner opened the windows, swept the floor, and lined up his tools in the same order. People asked why he bothered. He said that when everything has its place, the work itself becomes simple.' },
  { id: 'p2', title: 'Night train', text: 'The night train left the station exactly on time. Outside the window, the city lights thinned into villages, then into dark fields. A few passengers read, others slept, and one boy watched the reflections of the carriage drift over the landscape like a second, quieter world.' },
  { id: 'p3', title: 'Mountain weather', text: 'Weather in the mountains changes quickly. A clear blue morning can turn grey and cold by noon. Experienced climbers check the forecast, carry an extra layer, and know when to turn back. Reaching the top matters less than getting home safely.' },
  { id: 'p4', title: 'Learning anything', text: 'Most skills feel impossible at the beginning and obvious at the end. The middle is where people quit. Progress during that stage is real but quiet, so it is easy to miss. Writing things down is one way to notice how far you have actually come.' },
  { id: 'p5', title: 'The lighthouse', text: 'For over a hundred years, the lighthouse kept the same rhythm: three short flashes, then darkness. Sailors far out at sea counted the pattern to know exactly where they were. It never needed to be the brightest light on the coast, only the most reliable one.' },
  { id: 'p6', title: 'Rain', text: 'Rain started just as the bell rang. Some students ran, some waited under the roof, and a few simply walked through it, not bothered at all. By the time they reached the bus, everyone was equally wet, and somehow that made the whole thing funny.' },
];

export const DICTION_DRILLS: string[] = [
  'Red leather, yellow leather. (×5, then faster but still clear)',
  'Unique New York, you know you need unique New York.',
  'The tip of the tongue, the teeth, the lips.',
  'Peter Piper picked a peck of pickled peppers.',
  'She sells seashells by the seashore.',
  'Truly rural, truly rural, truly rural.',
  'A big black bug bit a big black bear.',
  'Six slippery snails slid slowly seaward.',
];

export const SPEAKING_PROMPTS: string[] = [
  'Explain something you know well to someone who knows nothing about it (60 s).',
  'Describe your ideal weekend in detail.',
  'Give your honest opinion on a game, film or song you like, and why.',
  'Explain how to do one exercise from your workout, step by step.',
  'Talk about a place you would like to visit and what you would do there.',
  'Retell something interesting that happened this week.',
  'Argue for one side: is it better to be early or exactly on time?',
  'Describe the room you are in to someone who cannot see it.',
];

export const VOICE_WARMUP: WarmupStep[] = [
  { name: 'Posture + breath', seconds: 30, detail: 'Stand tall, shoulders relaxed. 4 slow breaths into the belly, not the chest.' },
  { name: 'Gentle humming', seconds: 30, detail: 'Hum "mmm" at a comfortable, natural pitch. Feel the buzz on your lips. No pushing.' },
  { name: 'Lip trills', seconds: 20, detail: 'Blow air through relaxed lips ("brrr"). Easy and light.' },
];

export const VOICE_PRINCIPLES: string[] = [
  'Use your natural pitch. Your voice is still developing; do not push it lower or higher.',
  'Clarity comes from finishing words: the consonants at the end (t, d, k, s).',
  'Slower than feels natural is usually just right for listeners.',
  'Pauses are fine. Replace "um" with a short silence.',
  'If your throat feels sore or scratchy, stop for the day and drink water.',
];

// ---- Confidence ----
export interface Challenge { id: string; level: number; title: string; detail: string; skill: string }

export const CONFIDENCE_LEVELS = ['Comfort zone edge', 'Small interactions', 'Short conversations', 'Expressing yourself', 'Group situations', 'Stretch challenges'];

export const CHALLENGES: Challenge[] = [
  { id: 'c1a', level: 1, skill: 'Presence', title: 'Phone away in public', detail: 'Spend 10 minutes somewhere with people (bus, café, break) without checking your phone. Notice what you feel.' },
  { id: 'c1b', level: 1, skill: 'Eye contact', title: 'Greet with eye contact', detail: 'Say "hi" or "thanks" to 3 people today (cashier, teacher, neighbour) with brief eye contact and a normal voice.' },
  { id: 'c1c', level: 1, skill: 'Speaking up', title: 'Order or ask clearly', detail: 'Order food or ask for something yourself, clearly, at a normal volume. No mumbling.' },
  { id: 'c2a', level: 2, skill: 'Starting', title: 'Ask a real question', detail: 'Ask a classmate a genuine question you are curious about (homework, a game, their weekend). Listen to the answer.' },
  { id: 'c2b', level: 2, skill: 'Starting', title: 'Compliment something specific', detail: 'Give one sincere, specific compliment about something someone did or made (not their looks).' },
  { id: 'c2c', level: 2, skill: 'Asking', title: 'Ask a stranger for small help', detail: 'Ask someone for the time, directions or a recommendation in a shop.' },
  { id: 'c3a', level: 3, skill: 'Conversation', title: 'Keep it going: 3 exchanges', detail: 'Start a conversation and keep it going for at least 3 back-and-forths using follow-up questions ("How did that go?", "Why that one?").' },
  { id: 'c3b', level: 3, skill: 'Conversation', title: 'Talk to someone new', detail: 'Start a short conversation with someone in your class or club you rarely talk to.' },
  { id: 'c3c', level: 3, skill: 'Listening', title: 'Listen more than you talk', detail: 'In one conversation, focus on understanding the other person. Ask, listen, summarise back once.' },
  { id: 'c4a', level: 4, skill: 'Opinions', title: 'Share an honest opinion', detail: 'When asked what you think, give your actual opinion with one reason, calmly, even if others disagree.' },
  { id: 'c4b', level: 4, skill: 'Boundaries', title: 'Say a clear "no"', detail: 'Decline something you do not want to do, politely and without over-explaining: "No thanks, I\'ll pass."' },
  { id: 'c4c', level: 4, skill: 'Class', title: 'Answer or ask in class', detail: 'Raise your hand once to answer or ask a question in class.' },
  { id: 'c5a', level: 5, skill: 'Groups', title: 'Contribute in a group', detail: 'In a group conversation, add at least two comments or questions instead of just listening.' },
  { id: 'c5b', level: 5, skill: 'Groups', title: 'Invite someone', detail: 'Invite a person or small group to do something (play, study, walk, train).' },
  { id: 'c5c', level: 5, skill: 'Rejection', title: 'Ask, accepting any answer', detail: 'Ask for something where "no" is possible (join a group, borrow something, a favour). The goal is asking, not the result.' },
  { id: 'c6a', level: 6, skill: 'Speaking', title: 'Present or lead', detail: 'Volunteer for a presentation, reading aloud, or leading part of a group task.' },
  { id: 'c6b', level: 6, skill: 'Initiative', title: 'Join something new', detail: 'Attend a new club, class or trial session where you know few people (a martial arts trial counts).' },
  { id: 'c6c', level: 6, skill: 'Honesty', title: 'Have a slightly uncomfortable talk', detail: 'Bring up something you have been avoiding with a friend or family member, calmly and respectfully.' },
];

export const CONFIDENCE_GUIDES: { title: string; points: string[] }[] = [
  { title: 'Managing nervousness', points: ['Nervousness is normal and usually invisible to others.', 'Slow exhale breathing: in 4 s, out 6 s, five times.', 'Focus attention outward (on the other person) rather than on how you look.', 'Act before you feel ready; confidence follows action.'] },
  { title: 'Natural eye contact', points: ['Look at the person most of the time while listening, a bit less while speaking.', 'Breaking eye contact to think is normal.', 'Staring is not the goal; relaxed attention is.'] },
  { title: 'Starting conversations', points: ['Comment on the shared situation: "This homework is brutal, did you get question 3?"', 'Ask open questions (how, what, why) and follow up on the answer.', 'Share a little about yourself too, so it is not an interview.'] },
  { title: 'Handling rejection', points: ['A "no" is information about that moment, not about your worth.', 'Count attempts, not outcomes.', 'Everyone socially confident has been rejected many times.'] },
  { title: 'Setting boundaries', points: ['Short and calm: "I\'m not comfortable with that." "No, thanks."', 'You do not owe a long explanation.', 'Respect others\' boundaries the same way.'] },
  { title: 'Speaking in groups', points: ['Enter with a question or by building on what someone said.', 'Speak a bit louder and slower than feels natural.', 'It is fine to just listen sometimes.'] },
];

// ---- Nutrition ----
export const MEAL_STRUCTURE = [
  { name: 'Breakfast', time: 'within ~1 h of waking', note: 'Do not skip it, even if small. Liquid options count when you are not hungry.' },
  { name: 'Snack', time: 'mid-morning / school break', note: 'Something easy to carry.' },
  { name: 'Lunch', time: 'midday', note: 'A real meal: carbs + protein + vegetables.' },
  { name: 'Snack', time: 'after school or after training', note: 'Especially on training days.' },
  { name: 'Dinner', time: 'evening, 2–3 h before bed', note: 'Protein, carbs, vegetables.' },
];

export const FOOD_IDEAS: Record<string, string[]> = {
  Breakfast: ['Oats cooked in milk with banana and peanut butter', 'Eggs (scrambled/boiled) on toast', 'Wholegrain cereal with milk and fruit', 'Toast with peanut butter and banana', 'Smoothie: milk, banana, oats, peanut butter'],
  Lunch: ['Rice or pasta with chicken and vegetables', 'Wrap with chicken/turkey, salad and hummus', 'Sandwich with egg, tuna or chicken + fruit', 'Leftovers from dinner', 'Lentil or bean soup with bread'],
  Dinner: ['Rice/potatoes + meat or fish + vegetables', 'Pasta with meat sauce or lentil sauce', 'Stir-fry with chicken or tofu and noodles', 'Chili with beans and rice', 'Homemade burger with salad'],
  Snacks: ['Banana or other fruit', 'Handful of nuts or trail mix', 'Peanut butter sandwich', 'Milk or chocolate milk', 'Hummus with bread or crackers', 'Boiled eggs', 'Granola / muesli bar'],
};

export const PROTEIN_FOODS = ['Eggs', 'Chicken, turkey', 'Fish (tuna, salmon)', 'Milk', 'Beans, lentils, chickpeas', 'Peanut butter, nuts', 'Tofu', 'Lean meat'];

export const NUTRITION_PRINCIPLES = [
  'Regular meals matter more than perfect meals. Aim for 3 meals and 1–2 snacks.',
  'Include a protein food in each meal; it does not need to be measured.',
  'On training days, have a snack within a couple of hours after the workout.',
  'Water through the day. Pale yellow urine is a simple sign you are hydrated.',
  'No calorie counting, no restriction, no supplements needed. Food is fuel, not a test.',
  'If gaining weight feels hard, talk with a parent and your pediatrician. They can check your growth on a growth chart, which is the right tool at your age.',
];

// ---- Martial arts ----
export const GYM_CHECKS: { id: string; label: string }[] = [
  { id: 'teen', label: 'Has kids/teen or beginner classes' },
  { id: 'coach', label: 'Coach is qualified/certified and experienced with teenagers' },
  { id: 'trial', label: 'Offers a free or cheap trial class' },
  { id: 'safety', label: 'Safety culture: controlled sparring, no ego, protective gear required' },
  { id: 'sparring', label: 'Clear sparring policy for minors (no hard sparring early on)' },
  { id: 'parent', label: 'Parent/guardian has seen it and agreed' },
  { id: 'schedule', label: 'Schedule fits school and homework' },
  { id: 'clean', label: 'Clean facility, mats, first-aid available' },
];

export const SAFETY_PRINCIPLES: { title: string; body: string }[] = [
  { title: '1. Avoid', body: 'Most danger is avoided by awareness: notice situations that feel off and leave early. Not being there is the best defence.' },
  { title: '2. De-escalate', body: 'Calm voice, open hands, do not insult or provoke. Your pride is never worth getting hurt. Apologising to leave safely is a win.' },
  { title: '3. Create distance', body: 'Step back, keep something between you and the other person, keep your hands up in a non-threatening "fence" position.' },
  { title: '4. Escape', body: 'Leave toward people, light and exits. Running away is the correct technique.' },
  { title: '5. Get help', body: 'Tell an adult, teacher or call emergency services. Report threats and bullying.' },
  { title: 'Why train at all', body: 'Supervised training builds fitness, coordination, calm under pressure, and the confidence that usually prevents confrontations in the first place.' },
];

export const DISCIPLINES: { id: 'boxing' | 'muay-thai' | 'bjj'; name: string; desc: string }[] = [
  { id: 'boxing', name: 'Boxing', desc: 'Footwork, punching, defence, conditioning. Great for coordination and fitness.' },
  { id: 'muay-thai', name: 'Muay Thai', desc: 'Punches, kicks, knees, elbows and clinch. Very conditioning-heavy.' },
  { id: 'bjj', name: 'Brazilian Jiu-Jitsu', desc: 'Grappling and ground control. Teaches staying calm under pressure and controlling someone without striking.' },
];

// ---- Grooming & style ----
export const WARDROBE_BASICS: { id: string; label: string }[] = [
  { id: 'tees', label: '3–5 plain T-shirts that fit (black, white, grey, navy)' },
  { id: 'hoodie', label: 'A plain hoodie or crewneck sweatshirt in a dark colour' },
  { id: 'jeans', label: 'Dark jeans or chinos with a straight or slim (not skinny) fit' },
  { id: 'jacket', label: 'One clean outer layer (black bomber, navy jacket, or dark coat)' },
  { id: 'sneakers', label: 'Clean minimal sneakers (white or black)' },
  { id: 'socks', label: 'Plain socks and underwear in good condition' },
  { id: 'overshirt', label: 'One overshirt or button-up in navy, grey or black' },
  { id: 'belt', label: 'A simple black belt' },
];

export const STYLE_PRINCIPLES = [
  'Fit first: shoulder seams at your shoulder edge, sleeves end near the wrist, T-shirt hem around mid-fly.',
  'Your palette (navy, black, grey, white) all combine. Wear 2–3 colours at a time.',
  'Plain beats logos for a clean, modern look.',
  'Clean, unwrinkled and fresh-smelling counts more than brands.',
  'If you have a slim build, layering (T-shirt + overshirt or hoodie) and structured fabrics add visual width.',
];

export const HAIRCARE = [
  'Wash with a mild shampoo 2–4 times a week, or as needed if your scalp gets oily.',
  'Hair products (wax, gel) can clog pores on the forehead: wash hands after use and keep product off the skin.',
  'A trim every 4–6 weeks keeps any cut looking intentional.',
  'Bring 2–3 reference photos to the barber and ask what would work with your hair type and face. They can see what the app cannot.',
];

export const GLASSES_GUIDE = [
  'Frame width should roughly match the width of your face at the temples.',
  'The top of the frame should follow your brow line rather than sit far above or below it.',
  'Dark minimal frames (black, dark tortoise, matte navy, gunmetal) fit your aesthetic.',
  'Try frames in person and take a straight-on photo of each to compare later.',
  'Clean lenses daily and get frames adjusted if they slide down.',
];

export const APPEARANCE_QUESTIONS: { id: string; area: 'grooming' | 'style' | 'skin' | 'posture'; q: string; fix: string }[] = [
  { id: 'fit', area: 'style', q: 'Do your everyday clothes fit well (shoulders, length, not baggy)?', fix: 'Pick 2–3 items that fit best and wear those more. Replace ill-fitting basics one at a time.' },
  { id: 'clean', area: 'style', q: 'Are your clothes clean and unwrinkled when you leave the house?', fix: 'Hang or fold clothes right after washing; a 2-minute evening outfit check helps.' },
  { id: 'palette', area: 'style', q: 'Do your outfits stay mostly within navy, black, grey and white?', fix: 'Build outfits from your palette; save colour for one item at most.' },
  { id: 'shoes', area: 'style', q: 'Are your shoes clean?', fix: 'Wipe sneakers weekly; it is the most noticed detail.' },
  { id: 'hair', area: 'grooming', q: 'Has your hair been cut in the last ~6 weeks and does it look intentional?', fix: 'Book a trim and bring reference photos from your haircut list.' },
  { id: 'glasses', area: 'grooming', q: 'Are your glasses clean, straight, and sitting level on your face?', fix: 'Clean lenses daily; an optician adjusts frames for free in most shops.' },
  { id: 'nails', area: 'grooming', q: 'Are your nails trimmed and clean?', fix: 'Trim weekly, same day as your weekly review.' },
  { id: 'hygiene', area: 'grooming', q: 'Daily shower (or after training) and deodorant?', fix: 'Anchor it: shower after every workout and every morning or evening.' },
  { id: 'skinroutine', area: 'skin', q: 'Have you followed your skincare routine on most days?', fix: 'Shrink it to the minimum: cleanser + moisturizer at night, SPF in the morning.' },
  { id: 'stance', area: 'posture', q: 'In a side photo, are your ears roughly above your shoulders?', fix: 'Keep the daily posture routine, especially chin tucks and wall slides.' },
];

export const DENTAL_FACTS = [
  { title: 'Why teeth look yellow', body: 'It can be surface stains (food, drinks), plaque or tartar build-up, or simply your natural tooth shade — enamel is translucent and the layer under it is naturally yellowish. Only a dentist can tell which.' },
  { title: 'What actually helps', body: 'Brushing 2 min twice a day with fluoride toothpaste, flossing daily, and a professional cleaning remove deposits. Many people see a real difference after a cleaning.' },
  { title: 'Avoid', body: 'Lemon, baking soda, charcoal, scrubbing hard, or whitening kits without a dentist. They can damage enamel permanently and make teeth look more yellow.' },
  { title: 'Habits', body: 'Rinse with water after coloured drinks; limit sugary drinks; use a soft-bristled brush and replace it every 3 months.' },
];

export const SKIN_FACTS = [
  { title: 'Keep it simple', body: 'Gentle cleanser, moisturizer, sunscreen. Most acne routines fail because of too many products, not too few.' },
  { title: 'Treatments need advice', body: 'Over-the-counter treatments like benzoyl peroxide or adapalene can work well but can irritate. Choose one with a pharmacist or dermatologist and start slowly (e.g. every other night).' },
  { title: 'Give it time', body: 'Skin changes take 8–12 weeks to judge. Changing products every week makes it impossible to know what works.' },
  { title: 'Hands off', body: 'Picking and squeezing spreads inflammation and causes marks. Clean pillowcases and glasses nose pads also help.' },
  { title: 'Get help when', body: 'Acne is painful, deep (cysts or nodules), leaving marks or scars, or not improving after ~3 months of consistent care. A doctor or dermatologist has effective treatments.' },
  { title: 'Never', body: 'Toothpaste, lemon juice, baking soda, harsh scrubs, or DIY "hacks". They damage the skin barrier.' },
];
