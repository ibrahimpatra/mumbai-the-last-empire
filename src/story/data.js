// Story content for Chapter 1: contacts, missions and dialogue.
// Dialogue lines: [speaker, text, emotion]. Emotions: neutral happy laugh sad angry surprised worried smirk flirty.
import { P } from '../core/config.js';
import { ZOYA_POS, KAPOOR_POS } from '../world/bandra.js';

export const CONTACTS = {
  Rohan:  { role: 'Fixer · old friend', color: 0xe67e22 },
  Sethi:  { role: 'Businessman · Andheri', color: 0x8e44ad },
  Imran:  { role: 'Dockside contact', color: 0x16a085 },
  Priya:  { role: 'Sethi’s daughter', color: 0xc0392b },
  Meera:  { role: 'Your sister', color: 0xf1c40f },
  Aai:    { role: 'Mother', color: 0x95a5a6 },
  Zoya:   { role: 'DJ · Neon Mahal', color: 0xff4fd8 },
  Kapoor: { role: 'Film director', color: 0x3f51b5 },
};

// Step fields: k,l = city block (or x,z absolute) · w = name · c = shirt colour · t = objective text
// d = dialogue · still = stand in place · female/dress/skin = look · emote = what they do before you arrive
// type: 'dance' (dance with them for `need` s) | 'sit' (sit in a director's chair for `need` s)
export const MISSIONS = [
  { n: 'Rohan’s Favour', r: 3000, s: [
    { k: 3, l: 3, w: 'Rohan', t: 'Meet Rohan at the Bandra crossing', d: [
      ['Rohan', 'Aarav! Thank God. I need a favour. A big one.', 'worried'],
      ['Aarav', 'Rohan? It is midnight. What kind of favour?', 'surprised'],
      ['Rohan', 'Film reels from the studio. Someone wants them gone. Take them to Mr. Sethi in Andheri.', 'worried']] },
    { k: 6, l: 1, w: 'Sethi', t: 'Deliver the reels to Mr. Sethi', d: [
      ['Sethi', 'You brought them. Good. Your cousin owed me. Now you do too.', 'smirk'],
      ['Aarav', 'I only came to deliver.', 'angry'],
      ['Sethi', 'Everyone says that. At first.', 'smirk']] }] },
  { n: 'Night Run', r: 4500, s: [
    { k: 1, l: 6, w: 'Imran', t: 'Meet Imran at the docks', d: [
      ['Imran', 'You are late. Take this envelope. Do not open it.', 'angry'],
      ['Aarav', 'What is inside?', 'worried'],
      ['Imran', 'Your future. Or your funeral.', 'smirk']] },
    { k: 7, l: 7, w: 'Priya', t: 'Hand the envelope to Priya at Powai', female: true, d: [
      ['Priya', 'My father sent you? Thank you, Aarav.', 'happy'],
      ['Priya', 'Be careful who you trust in this city.', 'worried']] }] },
  { n: 'Family Secret', r: 6000, s: [
    { k: 0, l: 2, w: 'Meera', t: 'Meet your sister Meera at Marine Drive', female: true, d: [
      ['Meera', 'Bhaiya, did Papa ever mention Sethi?', 'worried'],
      ['Aarav', 'No. Why?', 'surprised'],
      ['Meera', 'Because his name is in Papa’s old diary. Come home.', 'sad']] },
    { k: 4, l: 4, w: 'Aai', t: 'Go home and speak to Aai', female: true, d: [
      ['Aai', 'Beta, sit. Some secrets are bigger than one family.', 'sad'],
      ['Aarav', 'Then tell me everything, Aai.', 'worried'],
      ['Aai', 'Not tonight. Tomorrow, the city changes for you.', 'sad']] }] },
  { n: 'Neon Mahal', r: 5000, gate: 'zoyaYes', gateText: 'Zoya messaged you. Open your phone (P) and reply.', s: [
    { x: ZOYA_POS.x, z: ZOYA_POS.z, w: 'Zoya', t: 'Find Zoya inside the Neon Mahal club, Bandra', female: true, dress: 0x6a1b9a, still: true, emote: 'dance2', d: [
      ['Zoya', 'You came! Rohan said you never go out. I like proving Rohan wrong.', 'laugh'],
      ['Aarav', 'I am not much of a dancer, to be honest.', 'worried'],
      ['Zoya', 'Nobody is, until the beat drops. Come. Stand on the floor and press 2. Let the city see you.', 'flirty']] },
    { type: 'dance', x: ZOYA_POS.x, z: ZOYA_POS.z, w: 'Zoya', t: 'Dance on the dance floor (press 2) with Zoya', need: 6, female: true, dress: 0x6a1b9a, still: true, emote: 'dance', d: [
      ['Zoya', 'Not bad, Aarav Malhotra! Not bad at all.', 'laugh'],
      ['Aarav', 'I think I need a drink after that.', 'laugh'],
      ['Zoya', 'Later. First, take my number. Kapoor, the director, is looking for a new face. Tomorrow, Filmistan Backlot.', 'flirty'],
      ['Aarav', 'Me? In a film?', 'surprised'],
      ['Zoya', 'Everyone in this city is acting, Aarav. Some just get paid for it.', 'smirk']] }] },
  { n: 'Action, Cut!', r: 7000, s: [
    { x: KAPOOR_POS.x, z: KAPOOR_POS.z, w: 'Kapoor', t: 'Meet director Kapoor at the Filmistan backlot', still: true, d: [
      ['Kapoor', 'So you are the boy Zoya keeps talking about. Stand there. Let me look at your face.', 'smirk'],
      ['Aarav', 'Sir, I am just here to watch.', 'worried'],
      ['Kapoor', 'Then sit in that chair and watch. Learn how a lie becomes a legend.', 'happy']] },
    { type: 'sit', x: 292.5, z: 241, w: 'Kapoor', t: 'Sit in a director’s chair (F) and watch the shoot', need: 5, still: true, d: [
      ['Kapoor', 'Did you see his face in the third take? Fear. Real fear. You cannot teach that.', 'surprised'],
      ['Aarav', 'The whole city feels like a film set.', 'smirk'],
      ['Kapoor', 'Exactly. And someone powerful is writing the script. Sethi wants you in his next picture. Be careful, Aarav.', 'worried']] }] },
];

// Phone messages fired at story moments
export const AFTER_MISSION = {
  0: [['Rohan', 'Sethi called me. He says you are “reliable”. Do not let it go to your head.']],
  1: [['Priya', 'Papa was in a good mood after your visit. That never happens.']],
  2: [['Zoya', 'Hey Aarav! Rohan gave me your number 😄 I am DJing tonight at Neon Mahal in Bandra. Come dance?'],
      { choice: 'Zoya', opts: [
        { label: 'I will be there 🎶', flag: 'zoyaYes', reply: 'Yesss! Find me on the dance floor. Do not be late!', rel: 8 },
        { label: 'Not tonight', reply: 'Your loss, Malhotra 😜 I will ask again.', rel: 0 }] }],
  3: [['Zoya', 'That was fun. Do not forget: Kapoor. Backlot. Tomorrow.']],
  4: [['Kapoor', 'You have a face the camera loves. Check your email for a contract. And watch your back.']],
};
export const START_MESSAGE = ['Rohan', 'Aarav, I need a favour. Meet me at the Bandra crossing. Marker is on your map.'];
