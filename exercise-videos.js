// Curated, exact exercise YouTube demonstrations verified against published tutorial listings.
// Never guess a video ID for an unverified or different exercise variant.
// The source is used only on a user-requested preview or to open an external video.
const VIDEOS = [
  {
    "names": [
      "Dumbbell Romanian Deadlift"
    ],
    "id": "aa57T45iFSE",
    "title": "How to Do a Dumbbell Romanian Deadlift",
    "creator": "National Academy of Sports Medicine (NASM)"
  },
  {
    "names": [
      "Dumbbell Lateral Raise"
    ],
    "id": "E3abEP8SIh0",
    "title": "Side Lateral Raise | Exercise Guide",
    "creator": "Bodybuilding.com"
  },
  {
    "names": [
      "Cable Rows",
      "Seated Cable Row",
      "Cable Row"
    ],
    "id": "xQNrFHEMhI4",
    "title": "Seated Cable Row | Exercise Guide",
    "creator": "Bodybuilding.com"
  },
  {
    "names": [
      "Hammer Curl"
    ],
    "id": "CFBZ4jN1CMI",
    "title": "How to Do a Dumbbell Hammer Curl",
    "creator": "National Academy of Sports Medicine (NASM)"
  },
  {
    "names": [
      "Bench Dip"
    ],
    "id": "WVeZDBhZwLA",
    "title": "How to Do a Bench Dip",
    "creator": "National Academy of Sports Medicine (NASM)"
  },
  {
    "names": [
      "Push Ups",
      "Push Up"
    ],
    "id": "WDIpL0pjun0",
    "title": "How to Do a Push-Up",
    "creator": "National Academy of Sports Medicine (NASM)"
  },
  {
    "names": [
      "Dumbbell Snatch"
    ],
    "id": "R0mhHuVrLHA",
    "title": "The Dumbbell Snatch",
    "creator": "CrossFit"
  },
  {
    "names": [
      "Barbell Thruster"
    ],
    "id": "L219ltL15zk",
    "title": "The Thruster",
    "creator": "CrossFit"
  },
  {
    "names": [
      "Front Squat"
    ],
    "id": "m4ytaCJZpl0",
    "title": "The Front Squat: CrossFit Foundational Movement",
    "creator": "CrossFit"
  },
  {
    "names": [
      "Air Squat"
    ],
    "id": "NadgdGWgsMI",
    "title": "CrossFit Coaching | Fix Your Air Squat",
    "creator": "CrossFit"
  },
  {
    "names": [
      "Cossack Squat"
    ],
    "id": "shYSWbqBJPM",
    "title": "Cossack Squat Tutorial & Progressions",
    "creator": "Flow Motion Fitness"
  },
  {
    "names": [
      "Sumo Deadlift"
    ],
    "id": "YMmy-PgCPVc",
    "title": "Sumo Deadlift (Tutorial) 101",
    "creator": "Nabil Lahlou"
  },
  {
    "names": [
      "Plank",
      "Plank Hold"
    ],
    "id": "xhk1JkbF2lg",
    "title": "How to Do a Plank",
    "creator": "National Academy of Sports Medicine (NASM)"
  },
  {
    "names": [
      "Rear Foot Elevated Split Squat"
    ],
    "id": "6XKBr20YI5M",
    "title": "Rear Foot Elevated Split Squat on a Box",
    "creator": "Ice Hockey Systems"
  },
  {
    "names": [
      "Jumping Jacks"
    ],
    "id": "uLVt6u15L98",
    "title": "How to Do a Jumping Jack",
    "creator": "National Academy of Sports Medicine (NASM)"
  },
  {
    "names": [
      "Bench Press (Dumbbell)",
      "Dumbbell Bench Press"
    ],
    "id": "4_QuyfOCI5U",
    "title": "How to Do a Dumbbell Bench Press",
    "creator": "National Academy of Sports Medicine (NASM)"
  },
  {
    "names": [
      "Dumbbell Pullover"
    ],
    "id": "5XO5KyDUAbE",
    "title": "Dumbbell Pullover: Technique, Dangers and Mistakes",
    "creator": "Powerexplosive"
  },
  {
    "names": [
      "Burpee",
      "Burpees"
    ],
    "id": "TU8QYVW0gDU",
    "title": "The Burpee",
    "creator": "CrossFit"
  },
  {
    "names": [
      "Tricep Kickback"
    ],
    "id": "Urn2TycUVjw",
    "title": "How to Do a Tricep Kickback",
    "creator": "Joanna Soh"
  },
  {
    "names": [
      "Deadlift"
    ],
    "id": "4x9vyLE3kos",
    "title": "Deadlift: Form, Mistakes and Muscles Worked",
    "creator": "BarBend"
  },
  // v3.15: FTS workout exercises, matched to tutorials that name the exact movement.
  {
    "names": [
      "Crunches"
    ],
    "id": "qZq9bNk1owk",
    "title": "How To Do A CRUNCH",
    "creator": "YouTube tutorial"
  },
  {
    "names": [
      "Leg Raise"
    ],
    "id": "sY2ZgV2Sj_s",
    "title": "Lying Leg Raise Exercise | Form, Tips & Common Mistakes",
    "creator": "YouTube tutorial"
  },
  {
    "names": [
      "Reverse Crunch"
    ],
    "id": "hQ1QoEOojM0",
    "title": "Reverse Crunches (Exercise Library)",
    "creator": "Exercise Library"
  },
  {
    "names": [
      "Russian Twists"
    ],
    "id": "gECM1zgh0oI",
    "title": "How to Do Russian Twists",
    "creator": "YouTube tutorial"
  },
  {
    "names": [
      "Wall Sit"
    ],
    "id": "pJ7Wqg0oc70",
    "title": "Wall Sit (Exercise Library)",
    "creator": "Exercise Library"
  },
  {
    "names": [
      "Goblet Squat"
    ],
    "id": "CkFzgR55gho",
    "title": "How to Perform Dumbbell Goblet Squat",
    "creator": "Physique Development"
  },
  {
    "names": [
      "Bicycle Crunches"
    ],
    "id": "hkriyVPOhmE",
    "title": "Bicycle Crunches (Exercise Library)",
    "creator": "Exercise Library"
  },
  {
    "names": [
      "Hollow Body Hold"
    ],
    "id": "EsnM8eBtazU",
    "title": "Hollow Body Hold - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Flutter Kick"
    ],
    "id": "7W4E0EkB200",
    "title": "Flutter Kicks (Exercise Library)",
    "creator": "Exercise Library"
  },
  {
    "names": [
      "Mountain Climbers"
    ],
    "id": "0u40V0AhzRM",
    "title": "Mountain Climbers (Exercise Library)",
    "creator": "Exercise Library"
  },
  {
    "names": [
      "Lying Toe Touches"
    ],
    "id": "xiGnJ11nlx0",
    "title": "Toe Touches (Exercise Library)",
    "creator": "Exercise Library"
  },
  {
    "names": [
      "Glute Bridge"
    ],
    "id": "PuMKfB5a3jg",
    "title": "Glute Bridges (Exercise Library)",
    "creator": "Exercise Library"
  },
  {
    "names": [
      "Dumbbell Push Press"
    ],
    "id": "oGw5Udj0uTo",
    "title": "Dumbbell Push Press - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Push Press"
    ],
    "id": "HLN9QFMWFcY",
    "title": "Push Press (Exercise Library)",
    "creator": "Exercise Library"
  },
  {
    "names": [
      "V Up"
    ],
    "id": "4X3xVPrSNNg",
    "title": "V-Up - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Squat Jumps"
    ],
    "id": "4WYZBd2OmPY",
    "title": "Jump Squat - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Back Rack Walking Lunges"
    ],
    "id": "bdbJ_aRjw-4",
    "title": "Barbell Walking Lunge - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Box Squat"
    ],
    "id": "h5pYUnwBgwI",
    "title": "Back Squat to Box - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Russian Kettlebell Swing"
    ],
    "id": "8C56NDNZ1i4",
    "title": "Russian Kettlebell Swing - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Dual Russian Kettlebell Swing"
    ],
    "id": "5Qn_Trd6wEM",
    "title": "Dual Russian Kettlebell Swing - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Standing Arnold Press"
    ],
    "id": "hHmFzFaSn7U",
    "title": "Standing Arnold Dumbbell Press - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Barbell Rows",
      "Bent Over Rows"
    ],
    "id": "9Gf-Ourup_k",
    "title": "Bent Over Barbell Row - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Single Arm Overhead Tricep Extension"
    ],
    "id": "lUKXtm-i21U",
    "title": "Single Arm Dumbbell Overhead Tricep Extension - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Pull Ups"
    ],
    "id": "jgFel4wZl3I",
    "title": "Strict Pull Up - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Incline Barbell Bench Press"
    ],
    "id": "PZ7waXzAzZc",
    "title": "Incline Barbell Bench Press - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Dumbbell Shoulder Press",
      "Dumbbell Strict Press"
    ],
    "id": "OM23fjJB3-0",
    "title": "Standing Dumbbell Press - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Strict Press"
    ],
    "id": "I7ND5OficOo",
    "title": "Strict Press - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Dumbbell Shrugs"
    ],
    "id": "pKJtAOoTuoE",
    "title": "DB Shrugs (Exercise Library)",
    "creator": "Exercise Library"
  },
  {
    "names": [
      "Overhead Tricep Extension"
    ],
    "id": "a9oPnZReIRE",
    "title": "Dumbbell Overhead Tricep Extension - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Seated Lat Pull Down Machine"
    ],
    "id": "U3Y_NsyDq60",
    "title": "Lat Pulldown (Exercise Library)",
    "creator": "Exercise Library"
  },
  {
    "names": [
      "Shoulder Tap"
    ],
    "id": "DyadWzu1FDo",
    "title": "Shoulder Taps (Exercise Library)",
    "creator": "Exercise Library"
  },
  {
    "names": [
      "Side Plank"
    ],
    "id": "HwDVaR-peOY",
    "title": "Lateral Plank (Exercise Library)",
    "creator": "Exercise Library"
  },
  {
    "names": [
      "Back Squat"
    ],
    "id": "Akd5xmZlsvg",
    "title": "Back Squat",
    "creator": "Catalyst Athletics"
  },
  {
    "names": [
      "Hamstring Curl"
    ],
    "id": "nWcdlwXzLHI",
    "title": "How to Lying Leg Curl",
    "creator": "Coach Kelly Cues"
  },
  {
    "names": [
      "Single Leg Press"
    ],
    "id": "vu2A6-eaB1g",
    "title": "Leg Press Single Leg",
    "creator": "Kraken Exercise Library"
  },
  {
    "names": [
      "Skips / Jump Rope"
    ],
    "id": "Y3wzaWE9QRY",
    "title": "Jump rope tutorial for beginners: the basic bounce",
    "creator": "YouTube tutorial"
  },
  {
    "names": [
      "Dumbbell Bicep Curl"
    ],
    "id": "l1tXK8CzxB4",
    "title": "Dumbbell Curl - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Alternating Isometric Dumbbell Curl"
    ],
    "id": "vS__NtouU34",
    "title": "Dumbbell Curl with Iso Hold - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Seated Alternating Bicep Curls"
    ],
    "id": "eZAvPxEB5Dw",
    "title": "Seated Alternating Dumbbell Curl - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Calf Raises",
      "Standing Calf Raises"
    ],
    "id": "hPA98_r-6e4",
    "title": "Standing DB Calf Raises (Exercise Library)",
    "creator": "Exercise Library"
  },
  {
    "names": [
      "Cable Flies"
    ],
    "id": "DjM_nYgRhjE",
    "title": "How to do Chest Flys (Cable)",
    "creator": "YouTube tutorial"
  },
  {
    "names": [
      "Cable Crossover"
    ],
    "id": "pJDbn8Kyx0o",
    "title": "Standing Cable Chest Fly: Demonstration",
    "creator": "YouTube tutorial"
  },
  {
    "names": [
      "Close Grip Bench Press"
    ],
    "id": "CGqKy5wiY8o",
    "title": "Close Grip Bench Press - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Dumbbell Walking Lunge"
    ],
    "id": "8fZxWTiIJWo",
    "title": "Dumbbell Walking Lunge - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Jumping Lunge"
    ],
    "id": "BR1A8T9SjIU",
    "title": "Jump Lunge - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Lunges"
    ],
    "id": "krxGoIpg9XQ",
    "title": "Lunge - OPEX Exercise Library",
    "creator": "OPEX Fitness"
  },
  {
    "names": [
      "Jack Knife Crunches"
    ],
    "id": "Pf0Y2yEk9tM",
    "title": "Jack Knife",
    "creator": "Catalyst Athletics"
  },
  {
    "names": [
      "Sit Up and Twist"
    ],
    "id": "VeaiCMYiucI",
    "title": "Rotating Sit-Up",
    "creator": "Catalyst Athletics"
  }
];

const normalise = name => String(name||'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();
const byName = new Map();
for (const video of VIDEOS) for (const alias of video.names) {
 const key=normalise(alias);
 if(byName.has(key))throw Error('Duplicate exercise video alias: '+key);
 byName.set(key,video);
}
export const CURATED_VIDEO_COUNT=VIDEOS.length;
export function getCuratedExerciseVideo(name) {
 const reference=byName.get(normalise(name));
 return reference && /^[A-Za-z0-9_-]{11}$/.test(reference.id) ? reference : null;
}
