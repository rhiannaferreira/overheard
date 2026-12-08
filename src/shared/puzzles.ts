/**
 * The daily conversations. Day N plays PUZZLES[(N - 1) % length].
 *
 * Writing rules (checked by puzzles.test.ts where a test can check them):
 * - exactly 6 lines, and line 1 contains the bleeped word;
 * - the word itself never appears unbleeped, in any form;
 * - early lines fit several words, later lines fit only one.
 */
import type { Puzzle } from './puzzle';

const C = {
  pink: '#ff5fa2',
  teal: '#22c3b5',
  amber: '#ffb020',
  violet: '#9b7bff',
  sky: '#4fb3ff',
  lime: '#8bd450',
  coral: '#ff7a59',
  slate: '#9aa3b8',
};

export const PUZZLES: readonly Puzzle[] = [
  {
    id: 'wedding-plus-one',
    kind: 'group',
    room: 'Wedding Squad 💍',
    owner: 'dana',
    title: 'The plus-one',
    setting: 'Group chat · Wedding Squad 💍',
    settingEmoji: '💍',
    answer: 'goat',
    accept: [],
    answerEmoji: '🐐',
    speakers: {
      priya: { name: 'Priya', avatar: '👰🏽', color: C.pink },
      marcus: { name: 'Marcus', avatar: '🕺🏿', color: C.teal },
      dana: { name: 'Dana', avatar: '💁🏼‍♀️', color: C.amber },
    },
    lines: [
      ['priya', "I can't believe Steph brought the [goat] to the wedding."],
      [
        'marcus',
        "In fairness the invite said plus one. It didn't say the plus one had to be a person.",
      ],
      [
        'dana',
        "The [goat] is wearing a little bow tie. Honestly it's dressed better than Kevin.",
      ],
      [
        'priya',
        'It just ate half the seating chart. Table 9 no longer exists.',
      ],
      [
        'marcus',
        "Now it's standing on the cake table headbutting the groom's cousin.",
      ],
      [
        'dana',
        'It keeps yelling MEHHH during the vows. The bride says that [goat] is her childhood pet and it stays.',
      ],
    ],
    aftermath:
      'Gerald the goat caught the bouquet. Nobody was brave enough to take it from him.',
  },
  {
    id: 'campsite-intruder',
    kind: 'group',
    room: 'Camping Trip 🏕️',
    owner: 'nia',
    title: 'Something in the tent',
    setting: 'Group chat · Camping Trip 🏕️',
    settingEmoji: '🏕️',
    answer: 'raccoon',
    accept: ['racoon', 'trash panda'],
    answerEmoji: '🦝',
    speakers: {
      leo: { name: 'Leo', avatar: '🧔🏻', color: C.lime },
      jamal: { name: 'Jamal', avatar: '😰', color: C.sky },
      nia: { name: 'Nia', avatar: '👩🏾‍🦱', color: C.coral },
    },
    lines: [
      ['leo', "Don't panic but there's a [raccoon] in Jamal's tent."],
      [
        'jamal',
        "WHY WOULD YOU TELL ME NOT TO PANIC. I AM IN THE TENT. I'M TEXTING FROM THE TENT.",
      ],
      [
        'leo',
        'It found the Doritos. It is making direct eye contact. It knows exactly what it did.',
      ],
      [
        'nia',
        "Don't try to fight it. Last year a [raccoon] opened my cooler latch with its little hands and took a whole rotisserie chicken.",
      ],
      [
        'jamal',
        "It's washing my granola bar in the water bottle before eating it. Very polite. Still a thief.",
      ],
      [
        'nia',
        'Ringed tail, black mask, zero shame. Classic [raccoon] behavior. Just let it have the snacks.',
      ],
    ],
    aftermath:
      "The raccoon left at dawn with the Doritos, a granola bar and one of Jamal's socks.",
  },
  {
    id: 'first-date-guest',
    kind: 'texts',
    room: 'Kayla',
    owner: 'bree',
    title: 'The third wheel',
    setting: 'Texts · Kayla ↔ Bree',
    settingEmoji: '🍝',
    answer: 'mom',
    accept: ['mum', 'mother', 'mommy', 'mama', 'ma', 'momma'],
    answerEmoji: '👩‍🦳',
    speakers: {
      kayla: { name: 'Kayla', avatar: '😐', color: C.pink },
      bree: { name: 'Bree', avatar: '👀', color: C.violet },
    },
    lines: [
      ['kayla', 'Date update: he brought his [mom].'],
      ['bree', 'TO DINNER???'],
      [
        'kayla',
        'She ordered for both of us. I got the soup. I did not want the soup.',
      ],
      [
        'kayla',
        'She asked about my credit score and whether I want kids "soon or very soon."',
      ],
      [
        'bree',
        'Ok but did his [mom] at least pay. Did he at least drive. Please tell me he drove.',
      ],
      [
        'kayla',
        "She drove. He sat in the back. She tucked his napkin in for him and told me to call her Mother, like he does. I'm going home.",
      ],
    ],
    aftermath:
      "His mom texted Kayla the next day to say she'd had a lovely time. He did not text.",
  },
  {
    id: 'shared-fridge',
    kind: 'group',
    room: 'Apt 4B 🏠',
    owner: 'theo',
    title: 'Who ate it?',
    setting: 'Group chat · Apt 4B 🏠',
    settingEmoji: '🏠',
    answer: 'lasagna',
    accept: ['lasagne'],
    answerEmoji: '🍝',
    speakers: {
      jess: { name: 'Jess', avatar: '😤', color: C.coral },
      theo: { name: 'Theo', avatar: '🙃', color: C.sky },
      sam: { name: 'Sam', avatar: '😬', color: C.lime },
    },
    lines: [
      [
        'jess',
        "Okay. Who ate my [lasagna]. I'm not mad. I'm just going to find you.",
      ],
      ['theo', "Wasn't me. I'm lactose intolerant and also a coward."],
      [
        'jess',
        'It took me four hours. I made the sauce from scratch. I made it for my MOM.',
      ],
      [
        'sam',
        'In my defense it was 3am, it was in the shared fridge and it smelled like an Italian grandma loved me.',
      ],
      [
        'jess',
        'There was a sticky note on the dish that said DO NOT TOUCH with a drawing of a fat orange cat. You KNOW whose favorite food that is.',
      ],
      [
        'sam',
        "I'll make you a new one. Noodle sheets, ricotta, meat sauce, mozzarella, layer after layer. Just stop staring at me through the wall.",
      ],
    ],
    aftermath:
      "Sam's replacement lasagna was crunchy in the middle. Jess ate all of it anyway.",
  },
  {
    id: 'family-dinner-bird',
    kind: 'live',
    room: 'Sunday dinner at Grandma Rosa’s',
    title: 'Language!',
    setting: 'Overheard · Sunday dinner at Grandma Rosa’s 🍗',
    settingEmoji: '🍗',
    answer: 'parrot',
    accept: ['parakeet', 'bird'],
    answerEmoji: '🦜',
    speakers: {
      rosa: { name: 'Grandma Rosa', avatar: '👵🏻', color: C.amber },
      mike: { name: 'Uncle Mike', avatar: '🧔🏻‍♂️', color: C.teal },
      zoe: { name: 'Zoe', avatar: '🧑🏻‍🎤', color: C.violet },
    },
    lines: [
      ['rosa', 'Which one of you taught the [parrot] that word?'],
      ['mike', 'Not me! I only taught it the Jeopardy theme.'],
      [
        'rosa',
        'It said it in front of Father Thomas. Twice. Then it laughed like your grandfather.',
      ],
      [
        'zoe',
        'In my defense it copies everything. It does the microwave beep now. And my ringtone.',
      ],
      [
        'rosa',
        "That [parrot] is 41 years old. It has never once said 'I love you, Rosa'.",
      ],
      [
        'mike',
        'It just flew onto the table, landed on the roast chicken and screamed PRETTY BIRD. Which is rude to the chicken.',
      ],
    ],
    aftermath:
      'The parrot is now banned from Sunday dinner. It said the word again on its way out.',
  },
  {
    id: 'family-wifi',
    kind: 'group',
    room: 'The Fam 👨‍👩‍👧',
    owner: 'ava',
    title: 'Tech support',
    setting: 'Group chat · The Fam 👨‍👩‍👧',
    settingEmoji: '👨‍👩‍👧',
    answer: 'password',
    accept: ['passcode', 'passwords'],
    answerEmoji: '🔑',
    speakers: {
      dad: { name: 'Dad', avatar: '👨🏼‍🦳', color: C.sky },
      mom: { name: 'Mom', avatar: '👩🏼', color: C.pink },
      ava: { name: 'Ava', avatar: '🙄', color: C.lime },
    },
    lines: [
      ['dad', "What's the [password]?"],
      [
        'ava',
        "Dad it's on a sticky note on the fridge. Under the magnet shaped like Florida.",
      ],
      ['dad', "The note says 'Biscuit'. Biscuit is not working."],
      [
        'mom',
        'I changed it after your Uncle Ray got into our Netflix and started watching on my profile.',
      ],
      [
        'dad',
        'Now the bank website says it needs a capital letter, a number AND a symbol. I am 61 years old.',
      ],
      [
        'ava',
        "Dad PLEASE stop typing the [password] in the family group chat. That's three times this week. Uncle Ray is IN this chat.",
      ],
    ],
    aftermath:
      "It's 'Biscuit2017!' now. Dad has written it on four sticky notes.",
  },
  {
    id: 'office-haunting',
    kind: 'slack',
    room: 'floor-3',
    title: 'Something’s wrong on floor 3',
    setting: 'Slack · #floor-3 💼',
    settingEmoji: '💼',
    answer: 'printer',
    accept: ['copier', 'printers'],
    answerEmoji: '🖨️',
    speakers: {
      ana: { name: 'Ana', avatar: '👩🏻‍💻', color: C.violet },
      raj: { name: 'Raj', avatar: '👨🏽‍💼', color: C.amber },
      gary: { name: 'Gary', avatar: '🤓', color: C.slate },
    },
    lines: [
      ['ana', 'Is anyone else’s [printer] screaming?'],
      [
        'raj',
        "Ours has been making that noise since Monday. IT says it's 'normal'.",
      ],
      [
        'ana',
        "It just spat out 40 blank pages and then one page that said 'help'.",
      ],
      [
        'gary',
        'I tried to unjam it with a butter knife. It is now more jammed. Also I need a new butter knife.',
      ],
      [
        'raj',
        "It's out of cyan so it refuses to do black and white copies. This is a hostage situation.",
      ],
      [
        'ana',
        'Moving my desk away from the [printer]. It has a paper tray, toner and a grudge.',
      ],
    ],
    aftermath:
      "IT replaced it on Friday. The new one printed 'help' on its first day.",
  },
  {
    id: 'backyard-dispute',
    kind: 'texts',
    room: 'Linda (next door)',
    owner: 'me',
    title: 'The view',
    setting: 'Texts · Neighbor Linda 🏡',
    settingEmoji: '🏡',
    answer: 'trampoline',
    accept: ['trampolines'],
    answerEmoji: '🤸',
    speakers: {
      linda: { name: 'Linda (next door)', avatar: '👩🏼‍🦰', color: C.coral },
      me: { name: 'Me', avatar: '🙂', color: C.teal },
    },
    lines: [
      ['linda', 'Your [trampoline] is ruining my view.'],
      ['me', "It's in my backyard, Linda. Your view is of my backyard."],
      [
        'linda',
        'The HOA letter will be in your mailbox. It says it is a safety hazard and very loud.',
      ],
      [
        'me',
        'Your kids climb the fence at 6am to use it. They are the loud part.',
      ],
      [
        'me',
        "I added a net around the edge after your son bounced so high he landed in your pool. You're welcome.",
      ],
      [
        'linda',
        'Anyway. Is it ok if the boys have their birthday party on your [trampoline] Saturday?',
      ],
    ],
    aftermath: 'Twelve kids came to the party. Linda jumped the highest.',
  },
  {
    id: 'karaoke-night',
    kind: 'group',
    room: 'Birthday Drinks 🎂',
    owner: 'jules',
    title: 'Dave’s big moment',
    setting: 'Group chat · Birthday Drinks 🎂',
    settingEmoji: '🎂',
    answer: 'karaoke',
    accept: [],
    answerEmoji: '🎤',
    speakers: {
      erin: { name: 'Erin', avatar: '🙈', color: C.pink },
      jules: { name: 'Jules', avatar: '🤭', color: C.violet },
      dave: { name: 'Dave', avatar: '😎', color: C.amber },
    },
    lines: [
      ['erin', 'Who signed Dave up for [karaoke]?'],
      [
        'jules',
        "He's been warming up in the bathroom for 20 minutes. He's doing lip trills. People are worried.",
      ],
      ['erin', 'He picked a nine minute song. NINE. MINUTES.'],
      [
        'dave',
        "Guys the bartender says [karaoke] ends at midnight. Can someone tell him I'm not done",
      ],
      [
        'jules',
        'He is standing on the bar holding the mic with both hands and crying during the key change.',
      ],
      [
        'erin',
        'The lyrics on the screen ended two minutes ago. He is just singing whatever he wants now.',
      ],
    ],
    aftermath:
      'The bar now has a karaoke rule: no songs longer than five minutes. It is called the Dave Rule.',
  },
  {
    id: 'birthday-card',
    kind: 'group',
    room: 'Roommates 🧹',
    owner: 'ben',
    title: 'It’s everywhere',
    setting: 'Group chat · Roommates 🧹',
    settingEmoji: '🧹',
    answer: 'glitter',
    accept: [],
    answerEmoji: '✨',
    speakers: {
      mia: { name: 'Mia', avatar: '😩', color: C.pink },
      ben: { name: 'Ben', avatar: '🫠', color: C.sky },
      jake: { name: 'Jake', avatar: '😇', color: C.lime },
    },
    lines: [
      ['mia', 'Why is there [glitter] in the toaster.'],
      ['ben', "Long story. Short version: Jake's birthday card exploded."],
      [
        'jake',
        "It was a prank card from my sister. It said 'Open for a surprise' and it was correct.",
      ],
      [
        'mia',
        'I just found some inside a SEALED jar of peanut butter. How. HOW.',
      ],
      [
        'mia',
        'It is in my hair. It is in my cereal. I sneezed this morning and it sparkled.',
      ],
      [
        'ben',
        "The landlord came by, saw the floor shimmering and asked if a unicorn died in here. We'll never get the [glitter] out of the carpet.",
      ],
    ],
    aftermath:
      'They moved out two years later. The new tenants still find glitter.',
  },
  {
    id: 'driving-lesson',
    kind: 'live',
    room: 'Dashcam · Driving lesson',
    title: 'Lesson one',
    setting: 'Dashcam audio · Driving lesson 🚗',
    settingEmoji: '🚗',
    answer: 'brake',
    accept: ['brakes', 'break', 'breaks', 'brake pedal'],
    answerEmoji: '🛑',
    speakers: {
      dad: { name: 'Dad', avatar: '😱', color: C.coral },
      chloe: { name: 'Chloe', avatar: '🫣', color: C.teal },
    },
    lines: [
      ['dad', 'THE [BRAKE]. THE [BRAKE], CHLOE.'],
      [
        'chloe',
        "I'M DOING IT! It's the one on the left, right? Left or right?",
      ],
      ['dad', 'Which is why we are now parked on the Johnsons’ lawn.'],
      [
        'chloe',
        'In fairness the gas and the [brake] are right next to each other. That is a design flaw.',
      ],
      [
        'dad',
        'There is a stop sign. Do you see the stop sign. Chloe, it is a big red octagon.',
      ],
      [
        'chloe',
        'Okay, okay, pressing the [brake] now! See? We stopped! Why are you holding the handle like that?',
      ],
    ],
    aftermath:
      'Chloe passed her test on the third try. The Johnsons put up a fence.',
  },
  {
    id: 'robot-escape',
    kind: 'group',
    room: 'Unit 3B 🏢',
    owner: 'ella',
    title: 'It got out again',
    setting: 'Group chat · Unit 3B 🏢',
    settingEmoji: '🏢',
    answer: 'roomba',
    accept: ['vacuum', 'robot vacuum', 'robovac'],
    answerEmoji: '🤖',
    speakers: {
      max: { name: 'Max', avatar: '🏃🏻', color: C.sky },
      ella: { name: 'Ella', avatar: '🤦🏾‍♀️', color: C.amber },
    },
    lines: [
      ['max', 'The [Roomba] got out again.'],
      ['ella', 'Got out of WHERE. It lives here. This is its home.'],
      [
        'max',
        'It went down the hall and into 3C. Mrs. Patel sent a photo of it stuck under her couch.',
      ],
      [
        'ella',
        "Yesterday it bumped into the same wall for an hour. It's trying to escape. It knows something.",
      ],
      [
        'max',
        'The cat rides on it now. They work as a team. Last night they sucked up one of my AirPods.',
      ],
      [
        'ella',
        "Can we please rename the [Roomba]. I'm not yelling 'COME BACK DUSTIN' down the hallway again. Its battery dies there and it just sits and beeps.",
      ],
    ],
    aftermath:
      'Mrs. Patel kept Dustin. He cleans her place now and seems happier.',
  },
  {
    id: 'secret-santa',
    kind: 'slack',
    room: 'secret-santa',
    title: 'Third year in a row',
    setting: 'Slack · #secret-santa 🎁',
    settingEmoji: '🎁',
    answer: 'candle',
    accept: ['candles'],
    answerEmoji: '🕯️',
    speakers: {
      tom: { name: 'Tom', avatar: '😑', color: C.slate },
      becca: { name: 'Becca', avatar: '😏', color: C.pink },
      lily: { name: 'Lily', avatar: '🎅🏻', color: C.lime },
    },
    lines: [
      ['tom', 'Third year in a row someone got me a [candle].'],
      ['becca', 'Maybe it’s a hint, Tom. Maybe you need to relax.'],
      ['tom', "This one is called 'Ocean Breeze'. It smells like a car wash."],
      [
        'lily',
        "At least it's not bath salts again. Light it at your desk and it'll cover up whatever Greg microwaves.",
      ],
      [
        'tom',
        'I did. It has three wicks. The smoke alarm went off. Facilities is here.',
      ],
      [
        'becca',
        'Facilities just said no open flames in the office, and the [candle] has to leave the building.',
      ],
    ],
    aftermath:
      'Tom is giving a candle to whoever he gets next year. The cycle continues.',
  },
  {
    id: 'two-am-haircut',
    kind: 'texts',
    room: 'Zoe',
    owner: 'abby',
    title: 'A 2am decision',
    setting: 'Texts · Zoe ↔ Abby',
    settingEmoji: '✂️',
    answer: 'bangs',
    accept: ['fringe'],
    answerEmoji: '✂️',
    speakers: {
      zoe: { name: 'Zoe', avatar: '🫥', color: C.violet },
      abby: { name: 'Abby', avatar: '😮‍💨', color: C.coral },
    },
    lines: [
      ['zoe', 'I cut my own [bangs] at 2am.'],
      ['abby', 'No. Zoe. We talked about this.'],
      ['zoe', 'They looked fine wet. Then they dried.'],
      [
        'abby',
        'You do this after every breakup. Every single one. Send a pic.',
      ],
      [
        'zoe',
        "They're about an inch long and a little diagonal. My whole forehead is out. My eyebrows look surprised.",
      ],
      [
        'abby',
        'Okay. Pin your [bangs] to the side with a clip, wear a headband for a month, and give me the kitchen scissors.',
      ],
    ],
    aftermath: 'Zoe wore a headband for six weeks. She says she meant to.',
  },
  {
    id: 'science-fair',
    kind: 'group',
    room: 'PTA Parents 🍎',
    owner: 'jen',
    title: 'Small, they said',
    setting: 'Group chat · PTA Parents 🍎',
    settingEmoji: '🍎',
    answer: 'volcano',
    accept: ['volcanoes'],
    answerEmoji: '🌋',
    speakers: {
      kim: { name: 'Kim', avatar: '😅', color: C.coral },
      jen: { name: 'Jen', avatar: '🧐', color: C.sky },
    },
    lines: [
      ['kim', 'The [volcano] was supposed to be a SMALL one.'],
      ['jen', "Is that why the principal's shoes are foamy?"],
      [
        'kim',
        'The instructions said one cup. Theo decided bigger cup = more science.',
      ],
      ['jen', 'The whole gym smells like vinegar. The art table is pink now.'],
      [
        'kim',
        "He used all the baking soda we had, then the cafeteria's. He named it Mount Theo.",
      ],
      [
        'jen',
        'Honestly it erupted, the lava was red and two judges ran. That [volcano] deserves first place.',
      ],
    ],
    aftermath:
      'Mount Theo got second place. First went to a potato battery, which Theo calls "rigged".',
  },
  {
    id: 'holiday-backup',
    kind: 'texts',
    room: 'Sis',
    owner: 'bro',
    title: 'Dad has a plan',
    setting: 'Texts · Sis ↔ Bro 🍂',
    settingEmoji: '🍂',
    answer: 'turkey',
    accept: ['turkeys'],
    answerEmoji: '🦃',
    speakers: {
      sis: { name: 'Sis', avatar: '🙄', color: C.amber },
      bro: { name: 'Bro', avatar: '😂', color: C.teal },
    },
    lines: [
      ['sis', "Mom says Dad isn't allowed near the [turkey] this year."],
      ['bro', 'Is this about the fire. This is about the fire.'],
      [
        'sis',
        "He's watched three YouTube videos and he's wearing safety goggles. Nobody asked him to.",
      ],
      [
        'bro',
        "Last year it was still frozen in the middle. He called it 'rustic'.",
      ],
      [
        'sis',
        'Grandma just pulled a backup [turkey] out of her purse. A whole one. 18 pounds. She knew.',
      ],
      [
        'bro',
        "Dad's lowering it into the deep fryer in the garage. Fire department just pulled up. Happy Thanksgiving 🍗",
      ],
    ],
    aftermath:
      "Grandma's backup turkey was perfect. Dad's is still being talked about at the fire station.",
  },
];
