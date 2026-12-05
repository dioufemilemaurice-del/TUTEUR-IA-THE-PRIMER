import { allows } from '@/core/commerce/plans';
import { Redirect, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { dailyPlan } from '@/core/daily/ritual';
import { STORIES, type PictureId, type Story } from '@/core/curriculum/content';
import { comprehensionSkillFor, SKILLS } from '@/core/curriculum/skills';
import { matchPageReading, type PageReading } from '@/core/agent/assessment';
import { assessSpokenAnswer } from '@/core/reading/comprehension';
import { addSample, fluencySample } from '@/core/reading/fluency';
import { addRecording } from '@/core/media/recordings';
import { newId } from '@/core/memory/store';
import { deleteClip, useVoiceNote } from '@/services/recorder';
import { pageFromScores } from '@/core/agent/pronunciation';
import { cloudSpeechOn, useCloudRead } from '@/services/cloudSpeech';
import { STORY_THEMES, storySkillFor, type StoryTheme } from '@/core/curriculum/story-check';
import { tr } from '@/core/types';
import { stickersFromEpisodes } from '@/core/rewards/stickers';
import { requestStory } from '@/services/stories';
import { listenOnce, speak, speechInputAvailable, stopSpeaking } from '@/services/voice';
import { t } from '@/state/i18n';
import { store, useLeon } from '@/state/LeonContext';
import { Button, ChoiceCard, Screen, Squish } from '@/ui/components';
import { ILLUSTRATED, Picture } from '@/ui/illustrations';
import { PageArt } from '@/ui/world/PageArt';
import { NavBar } from '@/ui/NavBar';
import { OpenReader, OpenShelf } from '@/ui/OpenLibrary';
import { openBookById, type OpenBook } from '@/core/library/open-books';
import { decodableById } from '@/core/curriculum/books';
import { coCreateBook, coCreateMenu, generatedBooks } from '@/core/curriculum/generated-books';
import { currentUnitIndex, keepMyBook } from '@/core/reading/cocreate';
import { goHome } from '@/ui/navigation';
import { Sticker, tiltFor } from '@/ui/stickers';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

/**
 * Library: decodable stories that unlock only when their letters have been
 * taught. "Read to me" highlights each word as LEON reads (echo reading);
 * "I'll read" lets the child read, then answers a literal question.
 */
/** The page that holds the answer (the first page sharing a word with it), read again on a miss. */
function lookBack(story: Story): string {
  const keys = story.question!.answer.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  return (story.pages.find((p) => keys.some((k) => p.text.toLowerCase().includes(k))) ?? story.pages[1] ?? story.pages[0]!).text;
}

/** Wall clock, read in event handlers only. */
const clock = () => Date.now();

function Reader({ story, onClose }: { story: Story; onClose: () => void }) {
  const { learner, saveLearner, household, track } = useLeon();
  // Same rule as lessons: the microphone is used only with the grown-up's consent.
  const cloudOn = cloudSpeechOn(household);
  const cloudRead = useCloudRead(cloudOn ? household.settings.serverUrl : undefined);
  const canListen = !!household.consent?.voiceProcessing && (speechInputAvailable() || cloudOn);
  const [page, setPage] = useState(0);
  const [word, setWord] = useState(-1);
  const [asking, setAsking] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [reading, setReading] = useState<PageReading | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const locale = learner!.profile.locale;
  const words = story.pages[page]!.text.split(' ');
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);

  // A story counts as read (garden flower, ritual step) once the child reaches its end:
  // the question answered, or the last page for a book without one.
  const finished = useRef(false);
  const latest = useRef(learner!);
  useEffect(() => {
    latest.current = learner!;
  });
  useEffect(() => {
    track({ e: 'activity_start', k: 'story', x: dailyPlan(latest.current, new Date()).complete });
    return () => {
      stopSpeaking();
      if (!finished.current) track({ e: 'activity_abandon', k: 'story' });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story.id]);
  const markRead = async (m = latest.current) => {
    if (finished.current) return;
    finished.current = true;
    const at = new Date().toISOString();
    await saveLearner({ ...m, storyLog: [...(m.storyLog ?? []), { storyId: story.id, at }].slice(-300), storiesRead: [...new Set([...(m.storiesRead ?? []), story.id])] });
    track({ e: 'activity_done', k: 'story' });
    track({ e: 'story_read', k: 'story' });
  };
  /** Words heard per minute on this page (observed only, never a mark; D-059). */
  const recordFluency = async (r: PageReading, startedAt: number) => {
    const sample = fluencySample(r, (clock() - startedAt) / 1000, story.id, new Date());
    if (!sample) return;
    const m = latest.current;
    await saveLearner({ ...m, fluency: addSample(m.fluency, sample) });
  };
  useEffect(() => {
    if (!story.question && page === story.pages.length - 1) void markRead();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  /** The child reads the page aloud; Leon shows the words it heard. Feedback only, never a mark. */
  const iRead = async () => {
    stopSpeaking();
    setReading(null);
    setNote(null);
    setListening(true);
    const startedAt = clock();
    if (cloudOn) {
      const scored = await cloudRead(locale, story.pages[page]!.text, Math.min(12000, 2500 + words.length * 700));
      if (scored.kind === 'scored') {
        setListening(false);
        const r = pageFromScores(story.pages[page]!.text, scored.words);
        setReading(r);
        void recordFluency(r, startedAt);
        const msg = r.outcome === 'read' ? T({ en: 'You read the whole page! Great reading.', fr: 'Tu as lu toute la page ! Bravo.', es: '¡Leíste toda la página! Muy bien.', pt: 'Você leu a página toda! Muito bem.' }) : T({ en: 'Nice reading! The green words are the ones I heard clearly.', fr: 'Belle lecture ! Les mots verts sont ceux que j’ai bien entendus.', es: '¡Buena lectura! Las palabras verdes son las que oí bien.', pt: 'Boa leitura! As palavras verdes são as que eu ouvi bem.' });
        setNote(msg);
        return speak(msg, { locale, voice: learner!.identity.voice });
      }
    }
    const res = await listenOnce(locale, 12000, words).promise;
    setListening(false);
    if (res.kind === 'unavailable' || res.kind === 'denied') {
      const msg = T({ en: 'I can’t listen on this device. Read it to a grown-up!', fr: 'Je ne peux pas écouter sur cet appareil. Lis-la à un adulte !', es: 'No puedo escuchar en este aparato. ¡Léelo a un adulto!', pt: 'Não consigo ouvir neste aparelho. Leia para um adulto!' });
      setNote(msg);
      return speak(msg, { locale, voice: learner!.identity.voice });
    }
    const r = matchPageReading(story.pages[page]!.text, res.kind === 'heard' ? res.hypotheses : []);
    setReading(r);
    void recordFluency(r, startedAt);
    const msg =
      r.outcome === 'read'
        ? T({ en: 'You read the whole page! Great reading.', fr: 'Tu as lu toute la page ! Bravo.', es: '¡Leíste toda la página! Muy bien.', pt: 'Você leu a página toda! Muito bem.' })
        : r.outcome === 'partly'
          ? T({ en: 'Nice reading! The green words are the ones I heard. Want to hear the page?', fr: 'Belle lecture ! Les mots verts sont ceux que j’ai entendus. On l’écoute ensemble ?', es: '¡Buena lectura! Las palabras verdes son las que oí. ¿La escuchamos juntos?', pt: 'Boa leitura! As palavras verdes são as que eu ouvi. Vamos ouvir juntos?' })
          : T({ en: 'I didn’t hear well. That’s okay — try again, or tap Read to me.', fr: 'Je n’ai pas bien entendu. Ce n’est pas grave : réessaie, ou touche Lis-moi.', es: 'No oí bien. No pasa nada: inténtalo otra vez o toca Léeme.', pt: 'Não ouvi bem. Tudo bem: tente de novo ou toque em Leia para mim.' });
    setNote(msg);
    await speak(msg, { locale, voice: learner!.identity.voice });
  };

  const readToMe = async () => {
    for (let i = 0; i < words.length; i++) {
      setWord(i);
      await speak(words[i]!, { locale, voice: learner!.identity.voice });
    }
    setWord(-1);
  };

  const answer = async (choice: string, modality: 'touch' | 'speech' = 'touch') => {
    const q = story.question!;
    const correct = choice === q.answer;
    const next = store.recordObservation(learner!, {
      skillId: comprehensionSkillFor(locale),
      outcome: correct ? 'correct' : 'incorrect',
      assisted: false,
      hintsUsed: 0,
      modality,
      captureConfidence: modality === 'touch' ? 1 : 0.8,
      at: new Date().toISOString(),
    });
    await saveLearner(next);
    await markRead(next);
    const msg = correct
      ? T({ en: 'Yes! You found it in the story.', fr: 'Oui ! Tu l’as trouvé dans l’histoire.', es: '¡Sí! Lo encontraste en el cuento.', pt: 'Sim! Você encontrou na história.' })
      : T({ en: 'Let’s look back in the story together.', fr: 'On regarde encore l’histoire ensemble.', es: 'Volvamos a mirar el cuento juntos.', pt: 'Vamos olhar a história de novo juntos.' }) + ' ' + lookBack(story);
    setResult(msg);
    await speak(msg, { locale, voice: learner!.identity.voice });
  };

  /** "Record me" (D-067): only when a grown-up chose to keep readings; the clip stays on this device. */
  const canKeep = !!household.settings.keepReadings && !!household.consent?.voiceProcessing;
  const voiceNote = useVoiceNote();
  const recordMe = async () => {
    if (!voiceNote.recording) {
      stopSpeaking();
      const ok = await voiceNote.start();
      if (!ok) setNote(T({ en: 'The microphone is not available.', fr: 'Le micro n’est pas disponible.', es: 'El micrófono no está disponible.', pt: 'O microfone não está disponível.' }));
      return;
    }
    const id = newId('reading');
    const seconds = await voiceNote.stop(id);
    if (seconds == null) return;
    const { memory, drop } = addRecording(latest.current, { id, kind: 'reading', refId: `${story.id}#${page}`, label: `${story.title} · p. ${page + 1}`, at: new Date().toISOString(), seconds }, new Date());
    for (const d of drop) await deleteClip(d.id);
    await saveLearner(memory);
    const msg = T({ en: 'Recorded! A grown-up can listen to it later.', fr: 'Enregistré ! Un adulte pourra l’écouter plus tard.', es: '¡Grabado! Un adulto podrá escucharlo luego.', pt: 'Gravado! Um adulto poderá ouvir depois.' });
    setNote(msg);
  };

  /** Oral comprehension (D-061): the child may say the answer; anything unclear falls back to the picture choices. */
  const canSay = !!household.consent?.voiceProcessing && speechInputAvailable();
  const sayAnswer = async () => {
    const q = story.question!;
    stopSpeaking();
    setResult(null);
    setListening(true);
    const res = await listenOnce(locale, 7000, q.choices).promise;
    setListening(false);
    const a = assessSpokenAnswer(q.answer, q.choices, res.kind === 'heard' ? res.hypotheses : []);
    if (a.outcome === 'uncertain' || !a.choice) {
      const msg = T({ en: 'I didn’t catch that. Tap your answer!', fr: 'Je n’ai pas bien entendu. Touche ta réponse !', es: 'No te oí bien. ¡Toca tu respuesta!', pt: 'Não ouvi bem. Toque na sua resposta!' });
      setResult(msg);
      return speak(msg, { locale, voice: learner!.identity.voice });
    }
    await answer(a.choice, 'speech');
  };
  const openQuestion = () => {
    stopSpeaking();
    setAsking(true);
    void speak(story.question!.prompt, { locale, voice: learner!.identity.voice });
  };

  return (
    <View style={{ flex: 1, padding: space.l, gap: space.m }} testID={`reader-${story.id}`}>
      <View style={styles.readerTop}>
        <Button title={t(locale, 'back')} kind="secondary" onPress={onClose} />
        <Text style={styles.pageNo}>{page + 1} / {story.pages.length}</Text>
      </View>
      {story.id.startsWith('ai-') && <Text style={styles.aiBadge} testID="ai-story-badge">{tr(locale, { en: 'Written with AI · checked by LEON', fr: 'Écrite avec l’IA · vérifiée par LEON', es: 'Escrita con IA · revisada por LEON', pt: 'Escrita com IA · verificada pelo LEON' })}</Text>}
      {!asking ? (
        <View style={[styles.page, shadow.card]}>
          <PageArt page={story.pages[page]!} size={150} />
          <Text style={styles.storyText} accessibilityLabel={story.pages[page]!.text}>
            {words.map((w, i) => (
              <Text key={i} style={i === word ? styles.wordOn : reading?.heard[i] ? styles.wordHeard : undefined}>
                {w}{i < words.length - 1 ? ' ' : ''}
              </Text>
            ))}
          </Text>
        </View>
      ) : (
        <View style={[styles.page, shadow.card]}>
          <Text style={styles.storyText}>{story.question!.prompt}</Text>
          <View style={{ gap: space.s, width: '100%' }}>
            {story.question!.choices.map((c) => (
              <ChoiceCard key={c} label={c} onPress={() => answer(c)} size="s" testID={`answer-${c}`} />
            ))}
          </View>
          {canSay && (
            <Button title={listening ? t(locale, 'listening') : T({ en: '🎤 Say it', fr: '🎤 Je réponds', es: '🎤 Lo digo', pt: '🎤 Eu respondo' })} kind="secondary" onPress={sayAnswer} disabled={listening} testID="say-answer" />
          )}
          {result && <Text style={styles.result}>{result}</Text>}
        </View>
      )}
      {!asking && note && <Text style={styles.result} testID="read-note">{note}</Text>}
      <View style={styles.readerActions}>
        {!asking && <Button title={t(locale, 'readToMe')} kind="secondary" onPress={readToMe} />}
        {!asking && canListen && (
          <Button title={listening ? t(locale, 'listening') : T({ en: 'I’ll read', fr: 'Je lis', es: 'Yo leo', pt: 'Eu leio' })} kind="secondary" onPress={iRead} disabled={listening} testID="i-read" />
        )}
        {!asking && canKeep && (
          <Button title={voiceNote.recording ? T({ en: '■ Stop', fr: '■ Stop', es: '■ Parar', pt: '■ Parar' }) : T({ en: '⏺ Record me', fr: '⏺ Je m’enregistre', es: '⏺ Grabarme', pt: '⏺ Gravar' })} kind="secondary" onPress={recordMe} testID="record-me" />
        )}
        {!asking && page < story.pages.length - 1 && <Button title={t(locale, 'next')} onPress={() => { stopSpeaking(); setWord(-1); setReading(null); setNote(null); setPage(page + 1); }} testID="story-next" />}
        {!asking && page === story.pages.length - 1 && story.question && <Button title={t(locale, 'question')} onPress={openQuestion} testID="story-question" />}
      </View>
    </View>
  );
}

const THEME_PICTURE: Record<StoryTheme, PictureId> = { animals: 'pig', sea: 'fish', friends: 'ant', food: 'apple', space: 'moon', garden: 'melon', music: 'star' };

/** A book made with the child (D-068): three choices, written on the device from decodable words. Not AI. */
function MakeBook({ onStory }: { onStory: (s: Story) => void }) {
  const { learner, saveLearner } = useLeon();
  const locale = learner!.profile.locale;
  const menu = coCreateMenu(locale, currentUnitIndex(learner!));
  const [name, setName] = useState<string | null>(null);
  const [animal, setAnimal] = useState<string | null>(null);
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const mine = learner!.myBooks ?? [];
  if (!menu) return null;
  const make = async (thing: string) => {
    const book = coCreateBook(menu, { name: name!, animal: animal!, thing }, clock() % 100000);
    if (!book) return;
    await saveLearner(keepMyBook(learner!, book, new Date()));
    setName(null);
    setAnimal(null);
    onStory(book);
  };
  const step = !name ? 'name' : !animal ? 'animal' : 'thing';
  return (
    <View style={[styles.newStory, shadow.card]} testID="make-book">
      <Text style={styles.h3}>{T({ en: 'Make a book with Leon', fr: 'Crée ton livre avec Léon', es: 'Crea tu libro con Leon', pt: 'Crie seu livro com o Leon' })}</Text>
      <Text style={styles.bookSub}>
        {step === 'name' ? T({ en: 'Who is the hero?', fr: 'Qui est le héros ?', es: '¿Quién es el héroe?', pt: 'Quem é o herói?' }) : step === 'animal' ? T({ en: 'Which animal friend?', fr: 'Quel animal l’accompagne ?', es: '¿Qué animal lo acompaña?', pt: 'Qual animal o acompanha?' }) : T({ en: 'And what do they find?', fr: 'Et qu’est-ce qu’ils trouvent ?', es: '¿Y qué encuentran?', pt: 'E o que eles encontram?' })}
      </Text>
      <View style={styles.themes}>
        {step === 'name' && menu.names.map((n) => <Button key={n} title={n} kind="secondary" onPress={() => setName(n)} testID={`make-name-${n}`} />)}
        {step === 'animal' && menu.animals.map((a) => (
          <Squish key={a.w} onPress={() => setAnimal(a.w)} label={a.w} testID={`make-animal-${a.w}`} style={styles.theme}>
            {a.pic ? <Picture id={a.pic} size={40} /> : <Text style={styles.bookSub}>{a.w}</Text>}
          </Squish>
        ))}
        {step === 'thing' && menu.things.map((x) => <Button key={x.w} title={x.w} kind="secondary" onPress={() => void make(x.w)} testID={`make-thing-${x.w}`} />)}
      </View>
      <Text style={styles.bookSub}>{T({ en: 'Leon writes it with words you can read. Made with you — not by AI.', fr: 'Léon l’écrit avec des mots que tu sais lire. Fait avec toi, pas par une IA.', es: 'Leon lo escribe con palabras que sabes leer. Hecho contigo, no por una IA.', pt: 'O Leon escreve com palavras que você sabe ler. Feito com você, não por IA.' })}</Text>
      {mine.length > 0 && (
        <View style={styles.themes}>
          {mine.slice(0, 8).map((b) => <Button key={b.id} title={`📘 ${b.title}`} kind="quiet" onPress={() => onStory(b)} testID="my-book" />)}
        </View>
      )}
    </View>
  );
}

/** Connected mode only: Leon asks the gateway for a brand-new decodable story. */
function NewStory({ onStory }: { onStory: (s: Story) => void }) {
  const { learner, household } = useLeon();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const locale = learner!.profile.locale;
  const base = household.settings.serverUrl;
  const skillId = storySkillFor(learner!.skills, locale);
  if (household.settings.mode !== 'connected' || !base || !skillId || !allows('ai-stories', household.entitlement, new Date())) return null;
  const ask = async (theme: StoryTheme) => {
    setBusy(true);
    setMsg(tr(locale, { en: 'Leon is writing…', fr: 'Léon écrit…', es: 'Leon está escribiendo…', pt: 'Leon está escrevendo…' }));
    const story = await requestStory(base, skillId, theme);
    setBusy(false);
    if (story) {
      setMsg(null);
      onStory(story);
    } else setMsg(tr(locale, { en: 'No new story this time. Pick a book from the shelf!', fr: 'Pas de nouvelle histoire cette fois. Choisis un livre sur l’étagère !', es: 'Esta vez no hay historia nueva. ¡Elige un libro del estante!', pt: 'Desta vez não tem história nova. Escolha um livro da estante!' }));
  };
  return (
    <View style={[styles.newStory, shadow.card]} testID="new-story">
      <Text style={styles.h3}>{tr(locale, { en: 'A new story, just for now', fr: 'Une histoire toute neuve', es: 'Una historia nueva', pt: 'Uma história novinha' })}</Text>
      <Text style={styles.bookSub}>{tr(locale, { en: 'Written with AI, then checked by LEON: only letters you know.', fr: 'Écrite avec l’IA, puis vérifiée par LEON : seulement des lettres que tu connais.', es: 'Escrita con IA y revisada por LEON: solo letras que conoces.', pt: 'Escrita com IA e verificada pelo LEON: só letras que você conhece.' })}</Text>
      <View style={styles.themes}>
        {STORY_THEMES.map((th) => (
          <Squish key={th} onPress={() => !busy && ask(th)} disabled={busy} label={th} testID={`theme-${th}`} style={styles.theme}>
            <Picture id={THEME_PICTURE[th]} size={44} />
          </Squish>
        ))}
      </View>
      {msg && <Text style={styles.result}>{msg}</Text>}
    </View>
  );
}

export default function Library() {
  const { learner } = useLeon();
  const params = useLocalSearchParams<{ story?: string; shelf?: string }>();
  // Opened from "Today with Leon": go straight to the book of the day.
  const [open, setOpen] = useState<Story | null>(() => decodableById(params.story));
  const [genShown, setGenShown] = useState(8);
  const [openShared, setOpenShared] = useState<OpenBook | null>(() => (params.story ? (openBookById(params.story) ?? null) : null));
  const [shelf, setShelf] = useState<'decodable' | 'together'>(params.shelf === 'together' ? 'together' : 'decodable');
  if (!learner) return <Redirect href="/welcome" />;
  const locale = learner.profile.locale;
  const isUnlocked = (s: Story) => {
    const st = learner.skills[s.requires];
    return !!st && (st.independentCorrect >= 1 || st.status === 'mastered');
  };
  // Books the child can read first; then only the next few locked ones, so the shelf stays short.
  const all = STORIES.filter((s) => s.locale === locale);
  const unlockedBooks = all.filter(isUnlocked);
  const order = (s: Story) => SKILLS.findIndex((k) => k.id === s.requires);
  const lockedBooks = all.filter((s) => !isUnlocked(s)).sort((a, b) => order(a) - order(b));
  const stories = [...unlockedBooks, ...lockedBooks.slice(0, 4)];
  const moreLocked = lockedBooks.length - 4;
  // Generated practice books (D-042): newest readable unit first.
  const practice = generatedBooks(locale).filter(isUnlocked).reverse();
  const readIds = new Set(learner.storiesRead ?? []);
  const stickers = stickersFromEpisodes(learner.episodes, ILLUSTRATED);
  if (openShared) {
    return (
      <Screen tint={colors.skyHigh}>
        <OpenReader book={openShared} onClose={() => (params.story ? goHome() : setOpenShared(null))} />
      </Screen>
    );
  }
  const mastered = Object.entries(learner.skills).filter(([id, st]) => id.includes('.dec.') && (st.status === 'mastered' || st.status === 'review-due')).length;
  if (open) {
    return (
      <Screen tint={colors.skyHigh}>
        <Reader story={open} onClose={() => (params.story ? goHome() : setOpen(null))} />
      </Screen>
    );
  }
  return (
    <Screen tint={colors.skyHigh}>
      <ScrollView contentContainerStyle={{ padding: space.l, gap: space.m }}>
        <Text style={styles.h1}>{t(locale, 'myLibrary')}</Text>
        <View style={styles.tabs} accessibilityRole="tablist">
          <Squish onPress={() => setShelf('decodable')} role="tab" selected={shelf === 'decodable'} label={tr(locale, { en: 'I read', fr: 'Je lis', es: 'Yo leo', pt: 'Eu leio' })} testID="tab-decodable" style={[styles.tab, shelf === 'decodable' && styles.tabOn]}>
            <Text style={[styles.tabText, shelf === 'decodable' && { color: '#FFFFFF' }]}>{tr(locale, { en: 'I read', fr: 'Je lis', es: 'Yo leo', pt: 'Eu leio' })}</Text>
          </Squish>
          <Squish onPress={() => setShelf('together')} role="tab" selected={shelf === 'together'} label={tr(locale, { en: 'We read together', fr: 'On lit ensemble', es: 'Leemos juntos', pt: 'Lemos juntos' })} testID="tab-together" style={[styles.tab, shelf === 'together' && styles.tabOn]}>
            <Text style={[styles.tabText, shelf === 'together' && { color: '#FFFFFF' }]}>{tr(locale, { en: 'We read together', fr: 'On lit ensemble', es: 'Leemos juntos', pt: 'Lemos juntos' })}</Text>
          </Squish>
        </View>
        {shelf === 'together' ? (
          <OpenShelf locale={locale} onOpen={setOpenShared} mastered={mastered} />
        ) : (
        <>
        <MakeBook onStory={setOpen} />
        <NewStory onStory={setOpen} />
        <View style={styles.shelf}>
          {stories.map((s) => {
            const unlocked = isUnlocked(s);
            return (
              <Squish key={s.id} onPress={() => unlocked && setOpen(s)} disabled={!unlocked} testID={`book-${s.id}`} style={[styles.book, shadow.card]}>
                <Picture id={s.pages[0]!.picture} size={92} />
                <Text style={styles.bookTitle}>{s.title}</Text>
                <Text style={styles.bookSub}>{unlocked ? `${s.pages.length} pages` : tr(locale, { fr: 'Bientôt : continue tes leçons', es: 'Pronto: sigue con tus lecciones', pt: 'Em breve: continue suas lições', en: 'Unlocks as you learn its letters' })}</Text>
              </Squish>
            );
          })}
        </View>
        {moreLocked > 0 && (
          <Text style={styles.bookSub} testID="more-books">
            {tr(locale, { en: `+ ${moreLocked} more books wake up as you learn`, fr: `+ ${moreLocked} autres livres se réveillent quand tu apprends`, es: `+ ${moreLocked} libros más despiertan mientras aprendes`, pt: `+ ${moreLocked} livros a mais acordam enquanto você aprende` })}
          </Text>
        )}
        <Text style={styles.h2} testID="practice-books">{tr(locale, { en: 'Little books to practise', fr: 'Petits livres pour s’entraîner', es: 'Libritos para practicar', pt: 'Livrinhos para praticar' })}</Text>
        {practice.length === 0 ? (
          <Text style={styles.bookSub}>{tr(locale, { en: 'They appear as you learn more letters: hundreds are waiting.', fr: 'Ils apparaissent quand tu apprends des lettres : des centaines t’attendent.', es: 'Aparecen cuando aprendes más letras: te esperan cientos.', pt: 'Eles aparecem quando você aprende mais letras: centenas esperam por você.' })}</Text>
        ) : (
          <>
            <Text style={styles.bookSub}>{tr(locale, { en: `${practice.length} books with only the letters you know`, fr: `${practice.length} livres avec seulement les lettres que tu connais`, es: `${practice.length} libros solo con las letras que conoces`, pt: `${practice.length} livros só com as letras que você conhece` })}</Text>
            <View style={styles.shelf}>
              {practice.slice(0, genShown).map((s) => (
                <Squish key={s.id} onPress={() => setOpen(s)} testID={`book-${s.id}`} style={[styles.book, shadow.card, { borderLeftColor: colors.meadowDeep }]}>
                  <Picture id={s.pages[0]!.picture} size={72} />
                  <Text style={styles.bookTitle}>{s.title}</Text>
                  <Text style={styles.bookSub}>{readIds.has(s.id) ? '✓ ' : ''}{s.pages.length} pages</Text>
                </Squish>
              ))}
            </View>
            {practice.length > genShown && <Button title={tr(locale, { en: 'More books', fr: 'Plus de livres', es: 'Más libros', pt: 'Mais livros' }) + ` (${practice.length - genShown})`} kind="secondary" onPress={() => setGenShown(genShown + 12)} testID="more-practice" />}
          </>
        )}
        </>
        )}

        <Text style={styles.h2} testID="sticker-album">{t(locale, 'myStickers')}</Text>
        {stickers.length === 0 ? (
          <Text style={styles.bookSub}>{t(locale, 'noStickers')}</Text>
        ) : (
          <View style={styles.album}>
            {stickers.map((st, i) => (
              <View key={st.episodeId} testID={`sticker-${i}`}>
                <Sticker id={st.picture} size={52} tilt={tiltFor(i)} />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
      <NavBar locale={locale} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.displayBold, fontSize: 32, color: colors.ink },
  h3: { fontFamily: fonts.display, fontSize: 20, color: colors.ink },
  newStory: { backgroundColor: colors.paper, borderRadius: radius.l, padding: space.m, gap: space.s },
  themes: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  theme: { width: 64, height: 64, borderRadius: radius.m, backgroundColor: colors.skyHigh, alignItems: 'center', justifyContent: 'center' },
  aiBadge: { alignSelf: 'center', fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.inkSoft, backgroundColor: '#FFF6E0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  h2: { fontFamily: fonts.display, fontSize: 24, color: colors.ink, marginTop: space.m },
  album: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m, padding: space.m, borderRadius: radius.l, backgroundColor: '#FFF6E0', borderWidth: 2, borderColor: '#F3DDAA', borderStyle: 'dashed' },
  tabs: { flexDirection: 'row', gap: space.s, backgroundColor: colors.paper, borderRadius: radius.pill, padding: 4, alignSelf: 'flex-start' },
  tab: { paddingHorizontal: space.l, minHeight: 48, justifyContent: 'center', borderRadius: radius.pill },
  tabOn: { backgroundColor: colors.consonant },
  tabText: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.ink },
  shelf: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  book: { width: 160, padding: space.m, borderRadius: radius.l, backgroundColor: colors.paper, alignItems: 'center', gap: 4, borderLeftWidth: 10, borderLeftColor: colors.coral },
  bookTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.ink, textAlign: 'center' },
  bookSub: { fontFamily: fonts.body, fontSize: 12, color: colors.inkSoft, textAlign: 'center' },
  readerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pageNo: { fontFamily: fonts.bodyMedium, color: colors.inkSoft },
  page: { flex: 1, backgroundColor: colors.paper, borderRadius: radius.l, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.l },
  storyText: { fontFamily: fonts.reading, fontSize: 36, lineHeight: 52, color: colors.ink, textAlign: 'center' },
  wordHeard: { color: colors.success, textDecorationLine: 'underline' },
  wordOn: { backgroundColor: '#FFE7A8', color: colors.consonant },
  result: { fontFamily: fonts.bodyMedium, fontSize: 18, color: colors.ink, textAlign: 'center' },
  readerActions: { flexDirection: 'row', gap: space.m, justifyContent: 'center', flexWrap: 'wrap' },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
