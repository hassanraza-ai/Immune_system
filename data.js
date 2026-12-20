// Distances, signal costs and delay values are tuned for play, not measured physiology.
export const sites=[
 {name:'Skin',area:'Forearm wound',title:'First breach',point:[-3.74,3.18,1.14],guard:'Platelet plug',effect:'Close the wound for 7 seconds and restore 8 tissue points.',info:'A cut has split the skin. Stop the bacteria before they damage the tissue. Send neutrophils to the red breach and use macrophages for longer patrols.',threats:['staph'],waves:3,color:0x854553,lesson:'Platelets and fibrin seal a cut. Neutrophils follow chemical signals out of nearby vessels to engulf bacteria.'},
 {name:'Nose',area:'Nasal lining',title:'On the wind',point:[0,6.95,1.68],guard:'Cilia sweep',effect:'Sweep free particles back and slow them for 6 seconds.',info:'Rhinovirus has slipped through the mucus. Antibodies catch free virus. Once a host turns purple, direct killer T cells to the infected cell.',threats:['rhino'],waves:3,color:0x424270,lesson:'Cilia carry mucus toward the throat. Antibodies intercept free viruses while cytotoxic T cells recognize infected cells.'},
 {name:'Mouth',area:'Gum line',title:'Under the gum',point:[0,6.64,1.58],guard:'Saliva rinse',effect:'Wash away 60% of each exposed bacterium’s health.',info:'A small injury at the gum line has let in chains of bacteria. Cover both sides with macrophages and send neutrophils after stragglers.',threats:['strep','staph'],waves:4,color:0x953c60,lesson:'Saliva carries protective molecules and rinses the mouth. Resident microbes usually coexist with us, but a broken barrier changes the risk.'},
 {name:'Eye',area:'Ocular surface',title:'Through the tears',point:[.32,7.32,1.43],guard:'Blink',effect:'Clear free viruses and push bacteria away from the tissue.',info:'Adenovirus and bacteria are moving across the tear film. Time a blink to clear free virus, then split your response between the remaining threats.',threats:['adeno','staph'],waves:4,color:0x23556f,lesson:'Blinking renews the tear film. Tears contain protective proteins and secretory IgA, which helps prevent microbes from attaching.'},
 {name:'Lungs',area:'Alveolar sacs',title:'Last breath',point:[-.94,4.19,.86],guard:'Surfactant',effect:'Tag exposed threats for double damage for 8 seconds.',info:'Influenza and pneumococci have reached the air sacs. Protect each cluster with a mix of macrophages, antibodies and killer T cells.',threats:['flu','pneumo'],waves:4,color:0x874360,lesson:'Alveolar macrophages patrol the air sacs. Some surfactant proteins bind microbes and help immune cells clear them.'},
 {name:'Gut',area:'Intestinal villi',title:'Inside the folds',point:[.64,1.24,1],guard:'Mucus layer',effect:'Slow movement and stop new entries for 8 seconds.',info:'A weakened intestinal barrier faces a surge of harmful E. coli and norovirus. Guard all three approaches. Use mucus to buy time between waves.',threats:['coli','noro'],waves:5,color:0x94543d,lesson:'Mucus and epithelial junctions separate much of the gut microbiota from deeper tissue. Some E. coli strains cause disease, many do not.'}
]
export const germs={
 staph:['Staphylococcus','b',0xf66032,36,.69,'Grape-like clusters of round bacteria. Neutrophils and macrophages engulf them.'],
 strep:['Streptococcus','b',0xffab35,50,.81,'Chains of round bacteria. These invaders take longer to clear than single clusters.'],
 rhino:['Rhinovirus','v',0xd575ff,24,.94,'A cold virus. Intercept particles before they enter cells in the nasal lining.'],
 adeno:['Adenovirus','v',0xfa5bbc,34,.9,'A virus that can affect the eye. Its capsid bears projecting fibers.'],
 flu:['Influenza','v',0xe069ff,36,1.04,'An enveloped respiratory virus. Spikes on its surface help it attach to host cells.'],
 pneumo:['Pneumococcus','b',0xff7541,65,.78,'Often seen in pairs, these bacteria can be surrounded by a protective capsule.'],
 coli:['E. coli','b',0xff963a,70,.92,'Rod-shaped bacteria. Some strains move using long filaments called flagella.'],
 noro:['Norovirus','v',0xcc78ff,32,1.12,'A non-enveloped intestinal virus. Its particles can move quickly in this scenario.'],
 infected:['Infected host','i',0xb054fc,55,0,'An infected cell can release more viruses. Use killer T cells to remove it.']
}
export const cells=[
 {name:'Neutrophil',key:'neutro',color:0x7bfaff,cost:20,speed:3.8,range:1.05,damage:25,life:21,role:'Fast response',desc:'Rushes to bacteria and engulfs them at close range. Short-lived, fast and inexpensive.'},
 {name:'Macrophage',key:'macro',color:0x54ffad,cost:35,speed:2.05,range:1.24,damage:21,life:41,role:'Sustained patrol',desc:'Engulfs bacteria and clears debris. Weak against free viruses. In play, a recruited monocyte matures on arrival.'},
 {name:'Antibody',key:'antibody',color:0xffdf7a,cost:25,speed:3.1,range:3,damage:24,life:23,role:'Free virus',desc:'Plasma cells secrete antibodies. This order sends a group of matching antibodies to bind free viruses before they enter a host.'},
 {name:'Killer T cell',key:'killer',color:0x81adff,cost:30,speed:3.15,range:1.6,damage:40,life:33,role:'Infected cells',desc:'Recognizes viral fragments displayed by infected cells and triggers their death. Cannot attack free particles.'}
]
export const pad=n=>String(n).padStart(2,'0')
