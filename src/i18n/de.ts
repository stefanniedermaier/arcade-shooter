import type en from './en';

const de: typeof en = {
  title: 'Cumulo',
  tagline: 'Eine kleine Wolke bekämpft Smog mit Wetter.',
  start: 'Start',
  back: 'Zurück',
  language: 'Sprache',
  kills: 'Besiegt: {n}',
  runEnded: 'Run vorbei',
  sectionCleared: 'Abschnitt geschafft',
  retry: 'Nochmal',
  elitePick: 'Elite besiegt',
  boss: 'Boss',
  bossAhead: 'Der Fabrikschlot wartet',
  bossDefeated: 'Fabrikschlot besiegt',
  thundercellUnlocked: 'Gewitterzelle freigeschaltet!',
  pickCard: 'Wähle eine Karte',
  section: 'Abschnitt {n}',
  level: 'Stufe {n}/{max}',
  rarity: { common: 'gewöhnlich', rare: 'selten', epic: 'episch' },
  cards: {
    heavyRain: { name: 'Starkregen', desc: '+20 % Feuerrate' },
    fatDrops: { name: 'Dicke Tropfen', desc: '+25 % Schaden, Tropfen 15 % größer' },
    downdraft: { name: 'Fallwind', desc: 'Tropfen 30 % schneller, +10 % Schaden' },
    broadFront: { name: 'Breite Front', desc: '+1 Tropfen pro Salve' },
    soakedThrough: { name: 'Durchnässt', desc: 'Tropfen durchdringen 1 weiteren Gegner' },
    compact: { name: 'Kompakt', desc: 'Trefferbox 15 % kleiner' },
    updraft: { name: 'Aufwind', desc: 'Die Wolke folgt der Eingabe 15 % direkter' },
    spray: { name: 'Sprühregen', desc: '+2 Tropfen pro Salve, −15 % Schaden pro Tropfen' },
    stormFront: { name: 'Sturmfront', desc: '+50 % Schaden, aber Trefferbox 25 % größer' },
  },
  controlsHint: 'Irgendwo ziehen, um die Wolke zu bewegen – sie feuert dauerhaft von selbst.',
};

export default de;
