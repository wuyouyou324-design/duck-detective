import type { NpcDefinition } from '../types/game';

export const NPCS: NpcDefinition[] = [
  {
    id: 'baker_bear',
    model: 'npc_baker_bear.glb',
    nameKey: 'npcs.baker_bear.name',
    titleKey: 'npcs.baker_bear.title',
    species: 'bear',
    accentColor: '#9c5a2d',
    homeLocationId: 'bakery',
    patrolPoints: [
      { x: -13.2, y: 0, z: -12.2 },
      { x: -11.5, y: 0, z: -8.5 },
      { x: -15.5, y: 0, z: -9.5 },
    ],
    voicePitch: 0.72,
    speed: 1.5,
    dialoguesByCase: {
      case_001: [
        {
          id: 'start',
          textKey: 'dialogue.baker_bear.c1_intro',
          choices: [
            { labelKey: 'dialogue.baker_bear.c1_q1', nextNodeId: 'morning' },
            { labelKey: 'dialogue.baker_bear.c1_q2', nextNodeId: 'suspects', requiresClueId: 'c1_crumb_tin' },
            { labelKey: 'dialogue.baker_bear.c1_q3', nextNodeId: 'trail' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'morning',
          textKey: 'dialogue.baker_bear.c1_morning',
          choices: [
            { labelKey: 'dialogue.baker_bear.c1_q2', nextNodeId: 'suspects', requiresClueId: 'c1_crumb_tin' },
            { labelKey: 'dialogue.baker_bear.c1_q3', nextNodeId: 'trail' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'suspects',
          textKey: 'dialogue.baker_bear.c1_suspects',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
        {
          id: 'trail',
          textKey: 'dialogue.baker_bear.c1_trail',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
      case_002: [
        {
          id: 'start',
          textKey: 'dialogue.baker_bear.c2_intro',
          choices: [
            { labelKey: 'dialogue.baker_bear.c2_ask', nextNodeId: 'seen' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'seen',
          textKey: 'dialogue.baker_bear.c2_seen',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
      case_003: [
        {
          id: 'start',
          textKey: 'dialogue.baker_bear.c3_intro',
          choices: [
            { labelKey: 'dialogue.baker_bear.c3_ask', nextNodeId: 'note' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'note',
          textKey: 'dialogue.baker_bear.c3_note',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
    },
    defaultDialogue: [
      {
        id: 'start',
        textKey: 'dialogue.baker_bear.default',
        choices: [{ labelKey: 'dialogue.common.bye', close: true }],
      },
    ],
  },
  {
    id: 'officer_dog',
    model: 'npc_officer_dog.glb',
    nameKey: 'npcs.officer_dog.name',
    titleKey: 'npcs.officer_dog.title',
    species: 'dog',
    accentColor: '#36588c',
    homeLocationId: 'police',
    patrolPoints: [
      { x: 13.5, y: 0, z: -11.2 },
      { x: 8.8, y: 0, z: -6.8 },
      { x: 11.2, y: 0, z: -13.0 },
    ],
    voicePitch: 0.9,
    speed: 2.0,
    dialoguesByCase: {
      case_001: [
        {
          id: 'start',
          textKey: 'dialogue.officer_dog.c1_intro',
          choices: [
            { labelKey: 'dialogue.officer_dog.c1_tip', nextNodeId: 'tip' },
            { labelKey: 'dialogue.officer_dog.c1_order', nextNodeId: 'order' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'tip',
          textKey: 'dialogue.officer_dog.c1_tip_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
        {
          id: 'order',
          textKey: 'dialogue.officer_dog.c1_order_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
      case_002: [
        {
          id: 'start',
          textKey: 'dialogue.officer_dog.c2_intro',
          choices: [
            { labelKey: 'dialogue.officer_dog.c2_log', nextNodeId: 'log' },
            { labelKey: 'dialogue.officer_dog.c2_order', nextNodeId: 'order' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'log',
          textKey: 'dialogue.officer_dog.c2_log_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
        {
          id: 'order',
          textKey: 'dialogue.officer_dog.c2_order_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
      case_003: [
        {
          id: 'start',
          textKey: 'dialogue.officer_dog.c3_intro',
          choices: [
            { labelKey: 'dialogue.officer_dog.c3_ask', nextNodeId: 'vault' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'vault',
          textKey: 'dialogue.officer_dog.c3_vault',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
    },
    defaultDialogue: [
      {
        id: 'start',
        textKey: 'dialogue.officer_dog.default',
        choices: [{ labelKey: 'dialogue.common.bye', close: true }],
      },
    ],
  },
  {
    id: 'curator_owl',
    model: 'npc_curator_owl.glb',
    nameKey: 'npcs.curator_owl.name',
    titleKey: 'npcs.curator_owl.title',
    species: 'owl',
    accentColor: '#7a2b34',
    homeLocationId: 'museum',
    patrolPoints: [
      { x: 0, y: 0, z: -20.5 },
      { x: -4.2, y: 0, z: -19.5 },
      { x: 4.2, y: 0, z: -19.5 },
    ],
    voicePitch: 0.8,
    speed: 1.3,
    dialoguesByCase: {
      case_001: [
        {
          id: 'start',
          textKey: 'dialogue.curator_owl.c1_intro',
          choices: [
            { labelKey: 'dialogue.curator_owl.c1_ask', nextNodeId: 'seen' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'seen',
          textKey: 'dialogue.curator_owl.c1_seen',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
      case_002: [
        {
          id: 'start',
          textKey: 'dialogue.curator_owl.c2_intro',
          choices: [
            { labelKey: 'dialogue.curator_owl.c2_idol', nextNodeId: 'idol' },
            { labelKey: 'dialogue.curator_owl.c2_glove', nextNodeId: 'glove', requiresClueId: 'c2_velvet_glove' },
            { labelKey: 'dialogue.curator_owl.c2_time', nextNodeId: 'time' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'idol',
          textKey: 'dialogue.curator_owl.c2_idol_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
        {
          id: 'glove',
          textKey: 'dialogue.curator_owl.c2_glove_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
        {
          id: 'time',
          textKey: 'dialogue.curator_owl.c2_time_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
      case_003: [
        {
          id: 'start',
          textKey: 'dialogue.curator_owl.c3_intro',
          choices: [
            { labelKey: 'dialogue.curator_owl.c3_ask', nextNodeId: 'ledger' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'ledger',
          textKey: 'dialogue.curator_owl.c3_ledger',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
    },
    defaultDialogue: [
      {
        id: 'start',
        textKey: 'dialogue.curator_owl.default',
        choices: [{ labelKey: 'dialogue.common.bye', close: true }],
      },
    ],
  },
  {
    id: 'barista_cat',
    model: 'npc_barista_cat.glb',
    nameKey: 'npcs.barista_cat.name',
    titleKey: 'npcs.barista_cat.title',
    species: 'cat',
    accentColor: '#2d684a',
    homeLocationId: 'cafe',
    patrolPoints: [
      { x: 13.8, y: 0, z: 8.0 },
      { x: 11.2, y: 0, z: 11.8 },
      { x: 15.8, y: 0, z: 11.5 },
    ],
    voicePitch: 1.25,
    speed: 1.7,
    dialoguesByCase: {
      case_001: [
        {
          id: 'start',
          textKey: 'dialogue.barista_cat.c1_intro',
          choices: [
            { labelKey: 'dialogue.barista_cat.c1_seen', nextNodeId: 'seen' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'seen',
          textKey: 'dialogue.barista_cat.c1_seen_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
      case_002: [
        {
          id: 'start',
          textKey: 'dialogue.barista_cat.c2_intro',
          choices: [
            { labelKey: 'dialogue.barista_cat.c2_ask', nextNodeId: 'seen' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'seen',
          textKey: 'dialogue.barista_cat.c2_seen',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
      case_003: [
        {
          id: 'start',
          textKey: 'dialogue.barista_cat.c3_intro',
          choices: [
            { labelKey: 'dialogue.barista_cat.c3_cup', nextNodeId: 'cup', requiresClueId: 'c3_midnight_cup' },
            { labelKey: 'dialogue.barista_cat.c3_time', nextNodeId: 'time' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'cup',
          textKey: 'dialogue.barista_cat.c3_cup_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
        {
          id: 'time',
          textKey: 'dialogue.barista_cat.c3_time_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
    },
    defaultDialogue: [
      {
        id: 'start',
        textKey: 'dialogue.barista_cat.default',
        choices: [{ labelKey: 'dialogue.common.bye', close: true }],
      },
    ],
  },
  {
    id: 'postman_rabbit',
    model: 'npc_postman_rabbit.glb',
    nameKey: 'npcs.postman_rabbit.name',
    titleKey: 'npcs.postman_rabbit.title',
    species: 'rabbit',
    accentColor: '#3a68a6',
    homeLocationId: 'square',
    patrolPoints: [
      { x: -6.8, y: 0, z: 3.6 },
      { x: -10.5, y: 0, z: 1.2 },
      { x: -5.2, y: 0, z: -2.0 },
    ],
    voicePitch: 1.38,
    speed: 2.3,
    dialoguesByCase: {
      case_001: [
        {
          id: 'start',
          textKey: 'dialogue.postman_rabbit.c1_intro',
          choices: [
            { labelKey: 'dialogue.postman_rabbit.c1_alibi', nextNodeId: 'alibi', grantsClueId: 'c1_rabbit_testimony' },
            { labelKey: 'dialogue.postman_rabbit.c1_confront', nextNodeId: 'confront', requiresClueId: 'c1_rabbit_watch' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'alibi',
          textKey: 'dialogue.postman_rabbit.c1_alibi_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
        {
          id: 'confront',
          textKey: 'dialogue.postman_rabbit.c1_confront_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
      case_002: [
        {
          id: 'start',
          textKey: 'dialogue.postman_rabbit.c2_intro',
          choices: [
            { labelKey: 'dialogue.postman_rabbit.c2_ask', nextNodeId: 'delivery' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'delivery',
          textKey: 'dialogue.postman_rabbit.c2_delivery',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
      case_003: [
        {
          id: 'start',
          textKey: 'dialogue.postman_rabbit.c3_intro',
          choices: [
            { labelKey: 'dialogue.postman_rabbit.c3_ask', nextNodeId: 'route' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'route',
          textKey: 'dialogue.postman_rabbit.c3_route',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
    },
    defaultDialogue: [
      {
        id: 'start',
        textKey: 'dialogue.postman_rabbit.default',
        choices: [{ labelKey: 'dialogue.common.bye', close: true }],
      },
    ],
  },
  {
    id: 'florist_fox',
    model: 'npc_florist_fox.glb',
    nameKey: 'npcs.florist_fox.name',
    titleKey: 'npcs.florist_fox.title',
    species: 'fox',
    accentColor: '#c95c22',
    homeLocationId: 'park',
    patrolPoints: [
      { x: -5.5, y: 0, z: 16.5 },
      { x: -1.5, y: 0, z: 19.5 },
      { x: 3.5, y: 0, z: 15.8 },
    ],
    voicePitch: 1.15,
    speed: 1.8,
    dialoguesByCase: {
      case_001: [
        {
          id: 'start',
          textKey: 'dialogue.florist_fox.c1_intro',
          choices: [
            { labelKey: 'dialogue.florist_fox.c1_ask', nextNodeId: 'park' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'park',
          textKey: 'dialogue.florist_fox.c1_park',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
      case_002: [
        {
          id: 'start',
          textKey: 'dialogue.florist_fox.c2_intro',
          choices: [
            { labelKey: 'dialogue.florist_fox.c2_ask', nextNodeId: 'park' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'park',
          textKey: 'dialogue.florist_fox.c2_park',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
      case_003: [
        {
          id: 'start',
          textKey: 'dialogue.florist_fox.c3_intro',
          choices: [
            { labelKey: 'dialogue.florist_fox.c3_ask', nextNodeId: 'body' },
            { labelKey: 'dialogue.florist_fox.c3_order', nextNodeId: 'order' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'body',
          textKey: 'dialogue.florist_fox.c3_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
        {
          id: 'order',
          textKey: 'dialogue.florist_fox.c3_order_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
    },
    defaultDialogue: [
      {
        id: 'start',
        textKey: 'dialogue.florist_fox.default',
        choices: [{ labelKey: 'dialogue.common.bye', close: true }],
      },
    ],
  },
  {
    id: 'mayor_pig',
    model: 'npc_mayor_pig.glb',
    nameKey: 'npcs.mayor_pig.name',
    titleKey: 'npcs.mayor_pig.title',
    species: 'pig',
    accentColor: '#a82a34',
    homeLocationId: 'square',
    patrolPoints: [
      { x: 6.8, y: 0, z: 2.2 },
      { x: 5.5, y: 0, z: -2.8 },
      { x: 8.5, y: 0, z: 5.0 },
    ],
    voicePitch: 0.78,
    speed: 1.2,
    dialoguesByCase: {
      case_001: [
        {
          id: 'start',
          textKey: 'dialogue.mayor_pig.c1_intro',
          choices: [
            { labelKey: 'dialogue.mayor_pig.c1_ask', nextNodeId: 'summary' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'summary',
          textKey: 'dialogue.mayor_pig.c1_summary',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
      case_002: [
        {
          id: 'start',
          textKey: 'dialogue.mayor_pig.c2_intro',
          choices: [
            { labelKey: 'dialogue.mayor_pig.c2_alibi', nextNodeId: 'alibi', grantsClueId: 'c2_mayor_testimony' },
            { labelKey: 'dialogue.mayor_pig.c2_confront', nextNodeId: 'confront', requiresClueId: 'c2_ledger_page' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'alibi',
          textKey: 'dialogue.mayor_pig.c2_alibi_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
        {
          id: 'confront',
          textKey: 'dialogue.mayor_pig.c2_confront_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
      case_003: [
        {
          id: 'start',
          textKey: 'dialogue.mayor_pig.c3_intro',
          choices: [
            { labelKey: 'dialogue.mayor_pig.c3_ask', nextNodeId: 'panic' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'panic',
          textKey: 'dialogue.mayor_pig.c3_panic',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
    },
    defaultDialogue: [
      {
        id: 'start',
        textKey: 'dialogue.mayor_pig.default',
        choices: [{ labelKey: 'dialogue.common.bye', close: true }],
      },
    ],
  },
  {
    id: 'night_raccoon',
    model: 'npc_night_raccoon.glb',
    nameKey: 'npcs.night_raccoon.name',
    titleKey: 'npcs.night_raccoon.title',
    species: 'raccoon',
    accentColor: '#3f4552',
    homeLocationId: 'park',
    patrolPoints: [
      { x: 0, y: 0, z: 24.5 },
      { x: 5.2, y: 0, z: 23.0 },
      { x: -4.2, y: 0, z: 23.0 },
    ],
    voicePitch: 0.85,
    speed: 1.9,
    dialoguesByCase: {
      case_003: [
        {
          id: 'start',
          textKey: 'dialogue.night_raccoon.c3_intro',
          choices: [
            { labelKey: 'dialogue.night_raccoon.c3_why', nextNodeId: 'why', grantsClueId: 'c3_raccoon_confession' },
            { labelKey: 'dialogue.night_raccoon.c3_ledger', nextNodeId: 'ledger', requiresClueId: 'c3_golden_ledger' },
            { labelKey: 'dialogue.common.bye', close: true },
          ],
        },
        {
          id: 'why',
          textKey: 'dialogue.night_raccoon.c3_why_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
        {
          id: 'ledger',
          textKey: 'dialogue.night_raccoon.c3_ledger_body',
          choices: [{ labelKey: 'dialogue.common.thanks', close: true }],
        },
      ],
    },
    defaultDialogue: [
      {
        id: 'start',
        textKey: 'dialogue.night_raccoon.default',
        choices: [{ labelKey: 'dialogue.common.bye', close: true }],
      },
    ],
  },
];
