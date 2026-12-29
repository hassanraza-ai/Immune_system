export const sites = [
  {
    name: 'Skin',
    guard: 'Platelet plug',
    color: 8734035,
    lesson:
      'Platelets and fibrin seal a cut. Neutrophils follow chemical signals out of nearby vessels to engulf bacteria.',
    threats: ['staph','fungus'],
  },
  {
    name: 'Nose',
    guard: 'Cilia sweep',
    color: 4342384,
    lesson:
      'Cilia carry mucus toward the throat. Antibodies intercept free viruses while cytotoxic T cells recognize infected cells.',
    threats: ['rhino'],
  },
  {
    name: 'Mouth',
    guard: 'Saliva rinse',
    color: 9780320,
    lesson:
      'Saliva carries protective molecules and rinses the mouth. Resident microbes usually coexist with us, but a broken barrier changes the risk.',
    threats: ['strep', 'staph'],
  },
  {
    name: 'Eye',
    guard: 'Blink',
    color: 2315631,
    lesson:
      'Blinking renews the tear film. Tears contain protective proteins and secretory IgA, which helps prevent microbes from attaching.',
    threats: ['adeno', 'staph'],
  },
  {
    name: 'Lungs',
    guard: 'Surfactant',
    color: 8864608,
    lesson:
      'Alveolar macrophages patrol the air sacs. Some surfactant proteins bind microbes and help immune cells clear them.',
    threats: ['flu', 'pneumo'],
  },
  {
    name: 'Gut',
    guard: 'Mucus layer',
    color: 9720893,
    lesson:
      'Mucus and epithelial junctions separate much of the gut microbiota from deeper tissue. Some E. coli strains cause disease, many do not.',
    threats: ['coli', 'noro','parasite'],
  },
]
export const germs = {
  staph: [
    'Staphylococcus',
    'b',
    16146482,
    36,
    0.69,
    'Grape-like clusters of round bacteria. Neutrophils and macrophages engulf them.',
  ],
  strep: [
    'Streptococcus',
    'b',
    16755509,
    50,
    0.81,
    'Chains of round bacteria. Some species normally live in the mouth and can enter damaged tissue.',
  ],
  rhino: [
    'Rhinovirus',
    'v',
    13989375,
    24,
    0.94,
    'A cold virus. Intercept particles before they enter cells in the nasal lining.',
  ],
  adeno: [
    'Adenovirus',
    'v',
    16407484,
    34,
    0.9,
    'A virus that can affect the eye. Its capsid bears projecting fibers.',
  ],
  flu: [
    'Influenza',
    'v',
    14707199,
    36,
    1.04,
    'An enveloped respiratory virus. Spikes on its surface help it attach to host cells.',
  ],
  pneumo: [
    'Pneumococcus',
    'b',
    16741697,
    65,
    0.78,
    'Often seen in pairs, these bacteria can be surrounded by a protective capsule.',
  ],
  coli: [
    'E. coli',
    'b',
    16750138,
    70,
    0.92,
    'Rod-shaped bacteria. Some strains move using long filaments called flagella.',
  ],
  noro: [
    'Norovirus',
    'v',
    13400319,
    32,
    1.12,
    'A non-enveloped virus that can inflame the stomach or intestine and cause vomiting and diarrhea.',
  ],
  fungus: [
    'Skin fungus','f',0xe1bc88,44,.68,
    'Branching filaments illustrate a superficial fungal infection. Phagocytes respond as the skin recovers.',
  ],
  parasite: [
    'Intestinal worm','p',0xed94b2,68,.57,
    'A large multicellular parasite can trigger eosinophil responses. Sustained gut illness costs nutrients.',
  ],
  infected: [
    'Infected host',
    'i',
    11556092,
    55,
    0,
    'An infected cell can release more viruses. Use killer T cells to remove it.',
  ],
}
export const cells = [
  {
    name: 'Neutrophil',
    key: 'neutro',
    color: 8125183,
    cost: 14,
    role: 'Fast response',
    desc: 'Rushes to bacteria and engulfs them at close range. Short-lived, fast and inexpensive.',
  },
  {
    name: 'Macrophage',
    key: 'macro',
    color: 5570477,
    cost: 20,
    role: 'Sustained patrol',
    desc: 'Engulfs bacteria and clears debris. Weak against free viruses. In play, a recruited monocyte matures on arrival.',
  },
  {
    name: 'Antibody',
    key: 'antibody',
    color: 16768890,
    cost: 22,
    role: 'Free virus',
    desc: 'Plasma cells secrete antibodies. This order sends a group of matching antibodies to bind free viruses before they enter a host.',
  },
  {
    name: 'Killer T cell',
    key: 'killer',
    color: 8498687,
    cost: 25,
    role: 'Infected cells',
    desc: 'Recognizes viral fragments displayed by infected cells and triggers their death. Cannot attack free particles.',
  },
]
export const pad = (n) => String(n).padStart(2, '0')
