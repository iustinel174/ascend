// Skill and strength progressions. Each path is an ordered ladder of stages.
// A stage is "learned" only when its unlock standard is met with clean technique
// in several separate sessions — not by doing the movement once.

export type PathId = 'handstand' | 'lsit' | 'push' | 'pike' | 'dip' | 'row' | 'vpull' | 'legs' | 'core';
export type Requirement = 'pullupBar' | 'rowStation';

export interface Stage {
  name: string;
  summary: string;
  metric: 'reps' | 'hold';
  range: [number, number]; // per-set reps or seconds
  perSide?: boolean;
  restSec: number;
  cues: string[]; // technique checklist
  mistakes: string[];
  test: string; // safe testing criteria
  unlock: { sets: number; target: number; sessions: number };
  prereq?: { path: PathId; stage: number }[];
  requires?: Requirement;
}

export interface SkillPath {
  id: PathId;
  name: string;
  group: 'Skill' | 'Push' | 'Pull' | 'Legs' | 'Core';
  primary?: boolean;
  why: string;
  stages: Stage[];
}

const SAFE = 'Test only when fresh, after the warm-up. Stop the set as soon as form breaks. No grinding, no testing two days in a row.';

export const PATHS: SkillPath[] = [
  {
    id: 'handstand',
    name: 'Handstand',
    group: 'Skill',
    primary: true,
    why: 'Your primary skill. Builds shoulder strength, wrist resilience, body control and balance, and it is the base for many advanced skills.',
    stages: [
      {
        name: 'Wrist prep + plank hold',
        summary: 'Prepare wrists and learn the "push the floor away" position.',
        metric: 'hold', range: [20, 40], restSec: 60,
        cues: ['Fingers spread, middle finger forward', 'Arms locked straight', 'Shoulders pushed away from the floor (upper back rounded slightly)', 'Body in one straight line, ribs down'],
        mistakes: ['Sagging hips', 'Shoulders shrugged to the ears', 'Skipping wrist warm-up'],
        test: SAFE + ' Hold a straight-arm plank on the floor.',
        unlock: { sets: 3, target: 30, sessions: 2 },
      },
      {
        name: 'Pike hold',
        summary: 'Hands on floor, hips high, shoulders stacked over hands. First inverted-ish load.',
        metric: 'hold', range: [15, 30], restSec: 60,
        cues: ['Hips high above shoulders', 'Arms by ears, elbows locked', 'Push tall through shoulders', 'Head neutral, look between hands'],
        mistakes: ['Bent elbows', 'Shoulders behind hands', 'Holding breath'],
        test: SAFE,
        unlock: { sets: 3, target: 30, sessions: 2 },
      },
      {
        name: 'Elevated pike hold',
        summary: 'Feet on a chair or box, body forms an L. Much more weight on the shoulders.',
        metric: 'hold', range: [15, 30], restSec: 75,
        cues: ['Hips directly over shoulders', 'Arms straight, by the ears', 'Stable surface for the feet', 'Active shoulders (push tall)'],
        mistakes: ['Feet on something that can slide', 'Collapsing into the shoulders', 'Arching the lower back'],
        test: SAFE + ' Use a stable chair against a wall.',
        unlock: { sets: 3, target: 30, sessions: 2 },
        prereq: [{ path: 'push', stage: 1 }],
      },
      {
        name: 'Wall walk + bail practice',
        summary: 'Walk feet up the wall partway (about 45–60°) and practise stepping out safely.',
        metric: 'hold', range: [10, 20], restSec: 90,
        cues: ['Can step or cartwheel out to either side calmly', 'Hands about a forearm length from the wall at first', 'Arms locked', 'Walk down under control'],
        mistakes: ['Going higher than you can safely come down from', 'Practising on a slippery floor', 'Locking elbows only on one side'],
        test: SAFE + ' Clear space around you. Bail practice comes first.',
        unlock: { sets: 3, target: 20, sessions: 2 },
        prereq: [{ path: 'handstand', stage: 2 }],
      },
      {
        name: 'Chest-to-wall handstand',
        summary: 'Walk up until the chest faces the wall and the body is nearly vertical.',
        metric: 'hold', range: [15, 45], restSec: 90,
        cues: ['Hands 10–20 cm from the wall', 'Body straight, ribs tucked, glutes tight', 'Shoulders fully open (arms by ears)', 'Toes pointed, legs together'],
        mistakes: ['Banana back (big arch)', 'Hands too far from the wall', 'Sinking into the shoulders'],
        test: SAFE,
        unlock: { sets: 3, target: 45, sessions: 3 },
        prereq: [{ path: 'handstand', stage: 3 }, { path: 'pike', stage: 1 }],
      },
      {
        name: 'Toe pulls (balance off the wall)',
        summary: 'From chest-to-wall, pull the toes off and find balance using finger pressure.',
        metric: 'hold', range: [3, 15], restSec: 90,
        cues: ['Balance with fingertips (press to stop falling over)', 'Small, calm corrections', 'Straight line maintained when off the wall', 'Return to wall gently'],
        mistakes: ['Pushing off hard with the feet', 'Bending arms to save balance', 'Rushing attempts while tired'],
        test: SAFE,
        unlock: { sets: 3, target: 10, sessions: 3 },
        prereq: [{ path: 'handstand', stage: 4 }],
      },
      {
        name: 'Freestanding kick-up',
        summary: 'Kick up in open space and hold short balances. Count your best clean holds.',
        metric: 'hold', range: [2, 10], restSec: 60,
        cues: ['Controlled kick (not a launch)', 'Reliable bail every time', 'Stacked line: wrists, shoulders, hips, feet', 'Finger pressure for balance'],
        mistakes: ['Kicking too hard and over-rotating', 'Training on a hard floor without space', 'Hundreds of tired attempts'],
        test: SAFE + ' Soft surface and open space. Max ~10 minutes of attempts.',
        unlock: { sets: 3, target: 5, sessions: 3 },
        prereq: [{ path: 'handstand', stage: 5 }],
      },
      {
        name: 'Freestanding handstand 15s',
        summary: 'Consistent freestanding holds. This is when you can honestly say you have a handstand.',
        metric: 'hold', range: [5, 20], restSec: 60,
        cues: ['Holds 10s+ most attempts', 'Straight line, minimal arch', 'Calm breathing', 'Controlled step-down'],
        mistakes: ['Counting lucky one-off holds', 'Arch to save balance'],
        test: SAFE,
        unlock: { sets: 3, target: 15, sessions: 3 },
        prereq: [{ path: 'handstand', stage: 6 }],
      },
      {
        name: 'Freestanding handstand 30s+',
        summary: 'Long, relaxed holds. Opens the door to handstand push-up and press work later.',
        metric: 'hold', range: [15, 45], restSec: 90,
        cues: ['Relaxed, stacked line', 'Hold 30s+ on most days', 'Clean entry and exit'],
        mistakes: ['Only training on good days'],
        test: SAFE,
        unlock: { sets: 2, target: 30, sessions: 3 },
        prereq: [{ path: 'handstand', stage: 7 }],
      },
    ],
  },
  {
    id: 'lsit',
    name: 'L-sit',
    group: 'Skill',
    why: 'Secondary skill. Builds compression, core and straight-arm strength, which also helps the handstand.',
    stages: [
      {
        name: 'Support hold', summary: 'Straight-arm support on parallettes or dip bars.', metric: 'hold', range: [10, 30], restSec: 60,
        cues: ['Elbows locked', 'Shoulders pushed down, away from ears', 'Chest proud, body still'],
        mistakes: ['Shrugged shoulders', 'Bent elbows', 'Swinging'],
        test: SAFE, unlock: { sets: 3, target: 30, sessions: 2 },
      },
      {
        name: 'Foot-supported L-sit', summary: 'On parallettes, heels stay on the floor while you push most weight off them.', metric: 'hold', range: [10, 20], restSec: 60,
        cues: ['Shoulders depressed', 'Legs straight, heels lightly touching', 'Hips pushed forward of hands slightly'],
        mistakes: ['Sitting back on the heels', 'Shrugging'],
        test: SAFE, unlock: { sets: 3, target: 20, sessions: 2 }, prereq: [{ path: 'lsit', stage: 0 }],
      },
      {
        name: 'Tuck L-sit', summary: 'Knees pulled to chest, feet off the floor.', metric: 'hold', range: [5, 15], restSec: 75,
        cues: ['Feet fully off the floor', 'Shoulders down', 'Knees tight to chest', 'Arms locked'],
        mistakes: ['Feet touching every second', 'Leaning far back'],
        test: SAFE, unlock: { sets: 3, target: 15, sessions: 2 }, prereq: [{ path: 'lsit', stage: 1 }],
      },
      {
        name: 'Advanced tuck L-sit', summary: 'Knees move away from chest; hips at 90°.', metric: 'hold', range: [5, 15], restSec: 75,
        cues: ['Thighs roughly parallel to floor', 'Back flatter than in the tuck', 'Shoulders down'],
        mistakes: ['Rounding into a ball', 'Holding breath'],
        test: SAFE, unlock: { sets: 3, target: 15, sessions: 3 }, prereq: [{ path: 'lsit', stage: 2 }, { path: 'core', stage: 1 }],
      },
      {
        name: 'One-leg L-sit', summary: 'One leg straight, one tucked. Alternate sides.', metric: 'hold', range: [5, 10], perSide: true, restSec: 75,
        cues: ['Straight leg locked and level', 'Toes pointed', 'Hips not dropping'],
        mistakes: ['Bent "straight" leg', 'Leg drooping to the floor'],
        test: SAFE, unlock: { sets: 3, target: 10, sessions: 3 }, prereq: [{ path: 'lsit', stage: 3 }],
      },
      {
        name: 'Full L-sit', summary: 'Both legs straight, level with the floor.', metric: 'hold', range: [5, 20], restSec: 90,
        cues: ['Legs straight and together', 'Legs at hip height', 'Shoulders down, arms locked'],
        mistakes: ['Knees bent', 'Counting a 1-second touch-and-go'],
        test: SAFE, unlock: { sets: 3, target: 15, sessions: 3 }, prereq: [{ path: 'lsit', stage: 4 }],
      },
    ],
  },
  {
    id: 'push',
    name: 'Push-up progression',
    group: 'Push',
    why: 'Chest, front shoulders and triceps. The base of all pushing strength.',
    stages: [
      {
        name: 'Incline push-up', summary: 'Hands on dip bars or a sturdy table edge.', metric: 'reps', range: [8, 15], restSec: 90,
        cues: ['Body straight head to heels', 'Elbows ~45° from body', 'Chest to the bar, full lockout'], mistakes: ['Flaring elbows wide', 'Half reps'],
        test: SAFE, unlock: { sets: 3, target: 15, sessions: 2 },
      },
      {
        name: 'Push-up', summary: 'Standard floor push-up, full range.', metric: 'reps', range: [6, 12], restSec: 90,
        cues: ['Chest close to the floor every rep', 'Elbows ~45°', 'Glutes and abs tight, no sagging', 'Full lockout at the top'],
        mistakes: ['Hips sagging or piking', 'Head reaching forward', 'Bouncing'],
        test: SAFE, unlock: { sets: 3, target: 12, sessions: 2 }, prereq: [{ path: 'push', stage: 0 }],
      },
      {
        name: 'Parallette deep push-up', summary: 'Hands on parallettes: chest goes below hand level for more range.', metric: 'reps', range: [6, 12], restSec: 90,
        cues: ['Lower until chest is between the hands', 'Shoulders comfortable, no pinching', 'Controlled 2-second descent'],
        mistakes: ['Going deeper than is comfortable for the shoulders', 'Losing body line'],
        test: SAFE, unlock: { sets: 3, target: 12, sessions: 2 }, prereq: [{ path: 'push', stage: 1 }],
      },
      {
        name: 'Decline push-up', summary: 'Feet on a chair; shifts load to upper chest and shoulders.', metric: 'reps', range: [6, 12], restSec: 90,
        cues: ['Stable chair', 'Body straight', 'Full range'], mistakes: ['Hips piking up', 'Feet slipping'],
        test: SAFE, unlock: { sets: 3, target: 12, sessions: 2 }, prereq: [{ path: 'push', stage: 2 }],
      },
      {
        name: 'Pseudo-planche push-up', summary: 'Hands turned out by the hips, shoulders leaned forward past the hands.', metric: 'reps', range: [5, 10], restSec: 120,
        cues: ['Shoulders stay ahead of hands the whole rep', 'Upper back rounded (protracted)', 'Wrists warmed up well'],
        mistakes: ['Losing the lean at the bottom', 'Ignoring wrist discomfort'],
        test: SAFE, unlock: { sets: 3, target: 10, sessions: 3 }, prereq: [{ path: 'push', stage: 3 }],
      },
      {
        name: 'Archer push-up', summary: 'One arm does most of the work while the other assists straight out.', metric: 'reps', range: [4, 8], perSide: true, restSec: 120,
        cues: ['Assisting arm stays straight', 'Working elbow tucked', 'Equal reps both sides'], mistakes: ['Twisting the hips'],
        test: SAFE, unlock: { sets: 3, target: 8, sessions: 3 }, prereq: [{ path: 'push', stage: 4 }],
      },
    ],
  },
  {
    id: 'pike',
    name: 'Pike push-up progression',
    group: 'Push',
    why: 'Vertical pushing for shoulders. Directly supports the handstand and future handstand push-ups.',
    stages: [
      {
        name: 'Pike push-up', summary: 'Hips high, head lowers toward a point in front of the hands.', metric: 'reps', range: [5, 10], restSec: 90,
        cues: ['Hips stay high', 'Head travels forward of hands (triangle)', 'Elbows track back, not flared'], mistakes: ['Turning it into a push-up', 'Partial range'],
        test: SAFE, unlock: { sets: 3, target: 10, sessions: 2 },
      },
      {
        name: 'Elevated pike push-up', summary: 'Feet on a chair; more bodyweight on the shoulders.', metric: 'reps', range: [5, 10], restSec: 120,
        cues: ['Hips over shoulders', 'Stable chair', 'Head to floor softly, controlled'], mistakes: ['Feet sliding', 'Dropping fast to the floor'],
        test: SAFE, unlock: { sets: 3, target: 10, sessions: 2 }, prereq: [{ path: 'pike', stage: 0 }],
      },
      {
        name: 'Deficit elevated pike push-up', summary: 'Hands on parallettes so the head can go below hand level.', metric: 'reps', range: [5, 10], restSec: 120,
        cues: ['Full range between parallettes', 'Controlled descent', 'Shoulders comfortable'], mistakes: ['Range you cannot control'],
        test: SAFE, unlock: { sets: 3, target: 10, sessions: 3 }, prereq: [{ path: 'pike', stage: 1 }],
      },
      {
        name: 'Wall handstand push-up negative', summary: 'From a wall handstand, lower slowly (3–5 s) to the floor/pad.', metric: 'reps', range: [2, 5], restSec: 150,
        cues: ['3–5 second lowering', 'Head lands softly on a pad', 'Come down safely after each rep'], mistakes: ['Dropping onto the head', 'Training this when tired'],
        test: SAFE + ' Use a folded mat under the head.', unlock: { sets: 3, target: 5, sessions: 3 }, prereq: [{ path: 'pike', stage: 2 }, { path: 'handstand', stage: 4 }],
      },
    ],
  },
  {
    id: 'dip',
    name: 'Dip progression',
    group: 'Push',
    why: 'Chest, triceps and shoulder stability using your dip bars.',
    stages: [
      {
        name: 'Dip-bar support hold', summary: 'Top position of a dip, arms locked.', metric: 'hold', range: [10, 30], restSec: 60,
        cues: ['Arms locked', 'Shoulders pushed down', 'Body still'], mistakes: ['Shrugging', 'Swinging legs'],
        test: SAFE, unlock: { sets: 3, target: 30, sessions: 2 },
      },
      {
        name: 'Dip negative', summary: 'Jump or step to the top, lower slowly over 3–5 s.', metric: 'reps', range: [3, 6], restSec: 90,
        cues: ['3–5 second lowering', 'Stop where shoulders are still comfortable (about upper arm parallel)', 'Slight forward lean'], mistakes: ['Dropping too deep', 'Fast, uncontrolled lowering'],
        test: SAFE, unlock: { sets: 3, target: 6, sessions: 2 }, prereq: [{ path: 'dip', stage: 0 }],
      },
      {
        name: 'Dip (3–8 reps)', summary: 'Full dips to a comfortable depth.', metric: 'reps', range: [3, 8], restSec: 120,
        cues: ['Controlled depth (comfortable, about parallel)', 'Full lockout', 'No kipping'], mistakes: ['Going so deep the front of the shoulder hurts', 'Bouncing at the bottom'],
        test: SAFE, unlock: { sets: 3, target: 8, sessions: 2 }, prereq: [{ path: 'dip', stage: 1 }, { path: 'push', stage: 1 }],
      },
      {
        name: 'Dip (8–12 reps)', summary: 'Building volume on full dips.', metric: 'reps', range: [8, 12], restSec: 120,
        cues: ['Same depth every rep', 'Smooth tempo'], mistakes: ['Shortening range as you tire'],
        test: SAFE, unlock: { sets: 3, target: 12, sessions: 3 }, prereq: [{ path: 'dip', stage: 2 }],
      },
    ],
  },
  {
    id: 'row',
    name: 'Rowing & scapular control',
    group: 'Pull',
    why: 'Upper back and lats balance all the pushing and support posture. Without a pull-up bar, this is your pulling work.',
    stages: [
      {
        name: 'Prone Y-T-W raises', summary: 'Lying face down, lift arms in Y, T and W shapes. Slow, with a 1-second squeeze.', metric: 'reps', range: [8, 12], restSec: 60,
        cues: ['Shoulder blades squeeze back and down', 'Thumbs up', 'Neck relaxed, forehead near the floor'], mistakes: ['Lifting with the lower back', 'Rushing'],
        test: SAFE, unlock: { sets: 3, target: 12, sessions: 2 },
      },
      {
        name: 'Prone swimmers', summary: 'Face down, sweep arms from overhead to the lower back and return.', metric: 'reps', range: [8, 12], restSec: 60,
        cues: ['Arms hover the whole time', 'Smooth, slow movement', 'Shoulders away from ears'], mistakes: ['Arching the low back', 'Arms touching down'],
        test: SAFE, unlock: { sets: 3, target: 12, sessions: 2 }, prereq: [{ path: 'row', stage: 0 }],
      },
      {
        name: 'Dip-bar row, knees bent', summary: 'Lie under a STABLE dip station, pull the chest to the bars. Only if the station cannot tip.', metric: 'reps', range: [6, 12], restSec: 90, requires: 'rowStation',
        cues: ['Station tested: does not tip or slide', 'Body straight from knees to shoulders', 'Pull elbows back, squeeze shoulder blades', 'Lower with control'],
        mistakes: ['Using a station that rocks', 'Shrugging', 'Hips sagging'],
        test: SAFE + ' Test the station by leaning back with your weight before every session.', unlock: { sets: 3, target: 12, sessions: 2 }, prereq: [{ path: 'row', stage: 1 }],
      },
      {
        name: 'Dip-bar row, straight legs', summary: 'Same row, legs straight: more of your weight.', metric: 'reps', range: [6, 12], restSec: 90, requires: 'rowStation',
        cues: ['Straight body line', 'Chest to bars', 'Pause 1 s at the top'], mistakes: ['Half reps'],
        test: SAFE, unlock: { sets: 3, target: 12, sessions: 2 }, prereq: [{ path: 'row', stage: 2 }],
      },
      {
        name: 'Dip-bar row, feet elevated', summary: 'Feet on a chair. Hardest horizontal row with your equipment.', metric: 'reps', range: [5, 10], restSec: 120, requires: 'rowStation',
        cues: ['Body stays rigid', 'Full range'], mistakes: ['Kipping with hips'],
        test: SAFE, unlock: { sets: 3, target: 10, sessions: 3 }, prereq: [{ path: 'row', stage: 3 }],
      },
    ],
  },
  {
    id: 'vpull',
    name: 'Pull-up progression',
    group: 'Pull',
    why: 'Vertical pulling for lats and arms. Locked until you have a pull-up bar.',
    stages: [
      {
        name: 'Dead hang', summary: 'Hang from the bar with straight arms.', metric: 'hold', range: [15, 40], restSec: 90, requires: 'pullupBar',
        cues: ['Full grip, thumbs around', 'Shoulders slightly engaged', 'Controlled step down'], mistakes: ['Dropping off the bar'],
        test: SAFE, unlock: { sets: 3, target: 40, sessions: 2 },
      },
      {
        name: 'Scapular pull', summary: 'From a hang, pull shoulders down without bending arms.', metric: 'reps', range: [6, 10], restSec: 90, requires: 'pullupBar',
        cues: ['Arms stay straight', 'Chest lifts slightly', 'Slow lowering'], mistakes: ['Bending elbows'],
        test: SAFE, unlock: { sets: 3, target: 10, sessions: 2 }, prereq: [{ path: 'vpull', stage: 0 }],
      },
      {
        name: 'Pull-up negative', summary: 'Start with chin over bar, lower over 3–5 s.', metric: 'reps', range: [3, 5], restSec: 120, requires: 'pullupBar',
        cues: ['3–5 s lowering', 'Full range to straight arms'], mistakes: ['Dropping the last half'],
        test: SAFE, unlock: { sets: 3, target: 5, sessions: 2 }, prereq: [{ path: 'vpull', stage: 1 }, { path: 'row', stage: 1 }],
      },
      {
        name: 'Pull-up (1–5)', summary: 'Strict pull-ups, chin over bar.', metric: 'reps', range: [1, 5], restSec: 150, requires: 'pullupBar',
        cues: ['Start from straight arms', 'Chin clearly over bar', 'No kipping'], mistakes: ['Half reps', 'Swinging'],
        test: SAFE, unlock: { sets: 3, target: 5, sessions: 3 }, prereq: [{ path: 'vpull', stage: 2 }],
      },
      {
        name: 'Pull-up (5–10)', summary: 'Building pull-up volume.', metric: 'reps', range: [5, 10], restSec: 150, requires: 'pullupBar',
        cues: ['Same strict standard'], mistakes: ['Losing range'],
        test: SAFE, unlock: { sets: 3, target: 10, sessions: 3 }, prereq: [{ path: 'vpull', stage: 3 }],
      },
    ],
  },
  {
    id: 'legs',
    name: 'Leg progression',
    group: 'Legs',
    why: 'Enough leg work for balanced development, athletic health and martial arts later.',
    stages: [
      {
        name: 'Bodyweight squat', summary: 'Full-depth squat, heels down.', metric: 'reps', range: [10, 20], restSec: 60,
        cues: ['Heels stay down', 'Knees track over toes', 'Chest up, depth as low as comfortable'], mistakes: ['Knees caving in', 'Heels lifting'],
        test: SAFE, unlock: { sets: 3, target: 20, sessions: 2 },
      },
      {
        name: 'Split squat', summary: 'Static lunge; back knee lowers toward the floor.', metric: 'reps', range: [8, 12], perSide: true, restSec: 60,
        cues: ['Front knee over mid-foot', 'Torso tall', 'Back knee nearly touches floor'], mistakes: ['Narrow stance (balance issues)', 'Pushing off the back leg'],
        test: SAFE, unlock: { sets: 3, target: 12, sessions: 2 }, prereq: [{ path: 'legs', stage: 0 }],
      },
      {
        name: 'Bulgarian split squat', summary: 'Rear foot on a chair.', metric: 'reps', range: [8, 12], perSide: true, restSec: 75,
        cues: ['Stable chair', 'Most weight on the front leg', 'Controlled descent'], mistakes: ['Front foot too close to chair'],
        test: SAFE, unlock: { sets: 3, target: 12, sessions: 2 }, prereq: [{ path: 'legs', stage: 1 }],
      },
      {
        name: 'Box pistol squat', summary: 'Single-leg squat down to a chair and back up.', metric: 'reps', range: [5, 8], perSide: true, restSec: 90,
        cues: ['Sit down slowly, do not drop', 'Knee tracks over toes', 'Arms forward for balance'], mistakes: ['Collapsing onto the chair'],
        test: SAFE, unlock: { sets: 3, target: 8, sessions: 3 }, prereq: [{ path: 'legs', stage: 2 }],
      },
    ],
  },
  {
    id: 'core',
    name: 'Core progression',
    group: 'Core',
    why: 'Core control for posture, handstand line and L-sit compression.',
    stages: [
      {
        name: 'Dead bug', summary: 'On your back, extend opposite arm and leg while keeping the low back down.', metric: 'reps', range: [6, 10], perSide: true, restSec: 45,
        cues: ['Low back stays pressed to the floor', 'Slow exhale as limbs extend', 'Opposite arm and leg'], mistakes: ['Back arching off the floor', 'Rushing'],
        test: SAFE, unlock: { sets: 3, target: 10, sessions: 2 },
      },
      {
        name: 'Hollow body tuck hold', summary: 'On your back, shoulders and feet off the floor, knees tucked.', metric: 'hold', range: [15, 30], restSec: 60,
        cues: ['Low back flat on the floor', 'Shoulder blades lifted', 'Chin slightly tucked'], mistakes: ['Low back lifting', 'Neck straining'],
        test: SAFE, unlock: { sets: 3, target: 30, sessions: 2 }, prereq: [{ path: 'core', stage: 0 }],
      },
      {
        name: 'Hollow body hold', summary: 'Legs extended low, arms overhead. Same shape as a good handstand.', metric: 'hold', range: [15, 30], restSec: 60,
        cues: ['Low back flat — raise legs higher if it lifts', 'Legs together, toes pointed', 'Arms by ears'], mistakes: ['Arched low back'],
        test: SAFE, unlock: { sets: 3, target: 30, sessions: 2 }, prereq: [{ path: 'core', stage: 1 }],
      },
      {
        name: 'Hollow rocks', summary: 'Rock in the hollow position without losing the shape.', metric: 'reps', range: [10, 20], restSec: 60,
        cues: ['Shape never changes', 'Rock from the whole body, not the legs'], mistakes: ['Folding at the hips'],
        test: SAFE, unlock: { sets: 3, target: 20, sessions: 3 }, prereq: [{ path: 'core', stage: 2 }],
      },
    ],
  },
];

export const PATH_BY_ID: Record<PathId, SkillPath> = Object.fromEntries(PATHS.map((p) => [p.id, p])) as Record<PathId, SkillPath>;

export function stageOf(pathId: PathId, index: number): Stage {
  const p = PATH_BY_ID[pathId];
  return p.stages[Math.max(0, Math.min(index, p.stages.length - 1))];
}
