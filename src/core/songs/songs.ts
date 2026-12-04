import type { TuneId } from '../audio/music';
import { graphemesFor, type PictureId } from '../curriculum/content';
import { tr, type Locale } from '../types';

/**
 * Leon's songs (D-026). Original lyrics, chanted by Leon over an original
 * backing tune. The letters song is built from the sounds THIS child has met,
 * so it grows with them. Text-to-speech cannot sing: these are rhythmic
 * chants; sung versions need a composer and a singer (docs/DELIVERY.md).
 */

export interface SongLine {
  text: string;
  picture?: PictureId;
}

export interface Song {
  id: 'letters' | 'counting' | 'goodnight';
  tune: TuneId;
  title: string;
  lines: SongLine[];
}

type L4 = { en: string; fr: string; es: string; pt: string };

const NUMBERS: Record<'en' | 'fr' | 'es' | 'pt', string[]> = {
  en: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
  fr: ['un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'],
  es: ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'],
  pt: ['um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'],
};

const key = (locale: Locale) => (locale.slice(0, 2) as 'en' | 'fr' | 'es' | 'pt');

export function lettersSong(locale: Locale, met: string[]): Song {
  const T = (l: L4) => tr(locale, l);
  const table = graphemesFor(locale);
  const refrain = T({
    en: 'Sounds in my ears, sounds on my tongue, I know my sounds, so here is my song!',
    fr: 'Des sons dans l’oreille, des sons dans la bouche, je connais mes sons, et ça me fait chanter !',
    es: 'Sonidos al oído, sonidos al hablar, conozco mis sonidos, ¡y los voy a cantar!',
    pt: 'Sons no ouvido, sons pra falar, eu sei os meus sons, e vou cantar!',
  });
  const lines: SongLine[] = [{ text: T({ en: 'Clap with me! Here come the sounds you know.', fr: 'Tape dans tes mains ! Voici les sons que tu connais.', es: '¡Aplaude conmigo! Aquí vienen los sonidos que conoces.', pt: 'Bata palmas comigo! Aí vêm os sons que você conhece.' }) }];
  const known = met.filter((g) => table[g]?.keyword);
  known.forEach((g, i) => {
    const info = table[g]!;
    lines.push({ text: `${info.say}, ${info.say}, ${info.keyword}!`, picture: info.picture });
    if (i % 3 === 2) lines.push({ text: refrain });
  });
  if (known.length % 3 !== 0 || known.length === 0) lines.push({ text: refrain });
  return { id: 'letters', tune: 'bounce', title: T({ en: 'The sound song', fr: 'La chanson des sons', es: 'La canción de los sonidos', pt: 'A canção dos sons' }), lines };
}

export function countingSong(locale: Locale): Song {
  const n = NUMBERS[key(locale)];
  const T = (l: L4) => tr(locale, l);
  return {
    id: 'counting',
    tune: 'march',
    title: T({ en: 'Fireflies count', fr: 'Les lucioles comptent', es: 'Las luciérnagas cuentan', pt: 'Os vaga-lumes contam' }),
    lines: [
      { text: T({ en: 'The fireflies wake up, one by one.', fr: 'Les lucioles se réveillent, une par une.', es: 'Las luciérnagas despiertan, una a una.', pt: 'Os vaga-lumes acordam, um por um.' }), picture: 'star' },
      { text: `${n.slice(0, 5).join(', ')}!` },
      { text: T({ en: 'Five little lights, shining in the night.', fr: 'Cinq petites lumières qui brillent dans la nuit.', es: 'Cinco lucecitas brillan en la noche.', pt: 'Cinco luzinhas brilham na noite.' }), picture: 'moon' },
      { text: `${n.slice(5).join(', ')}!` },
      { text: T({ en: 'Ten little lights — what a lovely sight!', fr: 'Dix petites lumières — quelle jolie lumière !', es: 'Diez lucecitas — ¡qué bonita vista!', pt: 'Dez luzinhas — que coisa mais bonita!' }), picture: 'star' },
      { text: T({ en: 'And now backwards, very slowly…', fr: 'Et maintenant à l’envers, tout doucement…', es: 'Y ahora al revés, muy despacio…', pt: 'E agora de trás pra frente, bem devagar…' }) },
      { text: `${[...n].reverse().join(', ')}… ${T({ en: 'shh, they’re asleep.', fr: 'chut, elles dorment.', es: 'shh, se durmieron.', pt: 'psiu, dormiram.' })}` },
    ],
  };
}

export function goodnightSong(locale: Locale): Song {
  const T = (l: L4) => tr(locale, l);
  return {
    id: 'goodnight',
    tune: 'lullaby',
    title: T({ en: 'Goodnight, island', fr: 'Bonne nuit, l’île', es: 'Buenas noches, isla', pt: 'Boa noite, ilha' }),
    lines: [
      { text: T({ en: 'The sun goes down on Leon’s island.', fr: 'Le soleil se couche sur l’île de Léon.', es: 'El sol se esconde en la isla de Leon.', pt: 'O sol se põe na ilha do Leon.' }), picture: 'sun' },
      { text: T({ en: 'Goodnight, little letters. Goodnight, little numbers.', fr: 'Bonne nuit, petites lettres. Bonne nuit, petits nombres.', es: 'Buenas noches, letritas. Buenas noches, numeritos.', pt: 'Boa noite, letrinhas. Boa noite, numerozinhos.' }) },
      { text: T({ en: 'Everything you learned stays with you while you sleep.', fr: 'Tout ce que tu as appris reste avec toi pendant que tu dors.', es: 'Todo lo que aprendiste se queda contigo mientras duermes.', pt: 'Tudo o que você aprendeu fica com você enquanto dorme.' }), picture: 'moon' },
      { text: T({ en: 'The moon is up. The stars are out.', fr: 'La lune est là. Les étoiles aussi.', es: 'Sale la luna. Salen las estrellas.', pt: 'A lua subiu. As estrelas também.' }), picture: 'star' },
      { text: T({ en: 'Goodnight from Leon. See you tomorrow, if you like.', fr: 'Bonne nuit de la part de Léon. À demain, si tu veux.', es: 'Buenas noches de parte de Leon. Hasta mañana, si quieres.', pt: 'Boa noite do Leon. Até amanhã, se você quiser.' }) },
    ],
  };
}

export function songsFor(locale: Locale, met: string[]): Song[] {
  return [lettersSong(locale, met), countingSong(locale), goodnightSong(locale)];
}
