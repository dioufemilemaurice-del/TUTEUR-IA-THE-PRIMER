# LEON privacy policy (draft)

## Who we are

LEON is a reading and math teacher app for children aged 4 to 7, published by [Publisher legal name]. Contact: [privacy contact email].

This notice is a draft under legal review. Until the review is complete, please do not enter real children’s data.

## What stays on the device

The child’s first name or nickname, age band and language; the teacher look the child designed; answers, skill estimates and lesson history; the child’s play world (what they planted, built and wrote on signs, friends helped, projects) and the themes the child or a parent chose as interests. Letter tracing and the games are not recorded.

All of this is stored only on this device. LEON has no account system and we do not receive it.

On iPhone, iPad and Android these records are encrypted (AES-256-GCM) with a key kept in the phone’s secure store (Keychain or Keystore). They are not included in phone backups. In the web version they are encrypted the same way, with a key the browser keeps for this site and that cannot be read out or copied with the data; in the rare browser frames that offer no such key store, they stay unencrypted in the browser’s storage.

## Voice

Speaking is optional and only happens after a parent turns on voice processing. It is used to read words in lessons and to read story pages aloud; the story check only shows which words were heard and never changes the child’s progress.

A parent can instead choose “a grown-up listens to read-aloud”: the grown-up taps whether the word was read, and no microphone is used.

On iPhone, iPad and Android, LEON uses the device’s on-device speech recognition: audio is not recorded, stored or sent anywhere. If the device has no on-device recognition, LEON offers tap answers instead.

In a web browser, the browser’s own speech service may process audio.

Recordings kept on this device (off unless a parent turns on “Keep read-aloud recordings”, or the child records a story for a drawing): the audio file stays on this device only, so a parent can listen to it in the parent space. It is never uploaded, synced between devices or included in the data export. Each reading recording is deleted after 30 days (at most 40 are kept), and all of them are deleted with the child’s data.

When the child reads a page aloud, LEON counts the words recognised per minute (“reading fluency”) and keeps that number on the device for the parent space. It is an indication, never a mark, and does not change the child’s progress.

LEON’s voice is pre-recorded audio shipped inside the app, or the device’s built-in speech engine. Nothing is sent to produce it, except in connected mode (below).

## Open library books

The “We read together” shelf holds openly licensed picture books (African Storybook, Pratham Books StoryWeaver, Global Digital Library, Global Storybooks, Book Dash) whose text ships inside the app. Their credits are shown on each book’s last page.

Book pictures are downloaded from those libraries’ public servers (some of them on GitHub) when a book is opened. Like any web request, this shows the device’s IP address to those servers; no name or data about the child is sent. A parent can turn book pictures off in the parent space.

On phones, the pictures of the last 30 books opened are kept in LEON’s own storage so they can be read again offline. Erasing all LEON data removes them too.

## Connected mode (off by default)

A parent can turn on connected mode in the parent space. LEON then sends the current skill, the age band and the teaching context of the exercise to the LEON gateway, which asks an AI service to choose among LEON’s built-in explanations and to write one short line.

The child’s name is never sent, and audio is sent only for cloud scoring (below). Free text is filtered and personal details are removed before sending. The gateway does not log request contents. AI service provider: [provider name and its terms for minors].

New stories: when the child asks for a new story, LEON sends only the reading unit and a theme (for example “the sea”). The story is checked by LEON on the gateway and again on the device, and is labelled as written with AI.

Natural voice for books: in connected mode, the text of a book page being read aloud is sent to the LEON gateway, which asks a text-to-speech service ([voice provider name]) for the audio. Only the book’s own text is sent, never anything the child said or typed.

Cloud scoring of reading aloud (off unless a parent turns it on separately): a few seconds of the child reading a known word or page are sent to the LEON gateway, together with the expected text, and forwarded to a pronunciation-assessment service ([speech provider name]) that returns a score per word. The gateway does not store or log the audio, and the provider’s terms must exclude using it for training. A low or unclear score never counts against the child.

## Family sync and classes (optional)

A parent can create a family to use LEON on several devices. Progress is encrypted on the device with a family secret the server never receives; the server stores only unreadable data and a version number.

If a parent joins a teacher’s class, only an alias chosen by the parent and four counts (lessons finished, skills mastered, current focus, language) are shared, and only when the parent taps “Share counts”. Names, answers and audio are never shared. The teacher can suggest LEON books or lessons to the class; the app only receives catalogue references, never a message or anything about other children. Deleting the family removes it from every class.

## Subscription (LEON Plus, optional)

Learning is free. A grown-up may subscribe to LEON Plus from the parent space, behind the parental gate. Payment is handled entirely by Apple (App Store) or Google (Google Play) under their own privacy policies; LEON never sees card details.

The app keeps on the device which plan is active and until when, so it can open the Plus features. When the family uses the publisher’s gateway (connected mode), the store’s proof of purchase is sent to it once, so it can confirm the subscription with Apple or Google. It contains no child data and is not kept. Otherwise no purchase data is sent to the publisher.

Cancel or change the subscription in your App Store or Google Play account settings at any time.

## What we never do

No advertising, no tracking, no analytics SDKs, no selling or sharing of data, no chat with other people, no links out of the app without a parental gate, and no purchases offered to children (subscriptions are only shown to a grown-up behind the parental gate).

## Parent controls

Behind the parental gate, a parent can see progress, export a child’s data, delete one child’s data or erase everything LEON stored on the device.

If something goes wrong on a screen, LEON notes the time, the screen and the first line of the technical error on this device, so a parent can see it in the parent space. It is never sent and is erased with everything else.

LEON counts a few usage numbers on this device only (when an activity starts, ends or stops early, which day, which kind of activity) so a parent can see the learning rhythm. They contain no name, answer, audio or text, are never sent, and can be deleted from the parent space.

A daily reminder exists only if a parent turns it on. It is scheduled on the phone itself (no push server, no device token) and contains no child data.

Data stays until you delete it or uninstall the app.

## Children’s privacy

LEON is designed for children and their parents. A parent sets up the app and gives consent. We intend to comply with COPPA (United States) and the GDPR (European Union, including the CNIL recommendations for minors).

Questions or requests: [privacy contact email].

## Changes

Version 2026-12-draft-5. We will show a new notice in the parent space before any change takes effect.
