# COPY.md — Tone Bible + safety copy (B4, P0)

Voice: **English/Hinglish (Roman)**, simple language, fun + dark + uncomfortable.
Satire of your own petty acts — never of victims, the disabled, or gods.

## 1. Voice chart

| DO ✅ | DON'T ❌ |
|---|---|
| "Arey yaar, office ki chai pi ke paise nahi diye?" | Jokes about murder/rape victims or their suffering |
| "Dost ka paisa wapas nahi kiya? Yama notes kar raha hai 📝" | Disability-as-punchline ("haha you'll be a stammering leper") |
| "Gift deke wapas le liya? Vaitarani me dubki pakki 🌊" | Caste slurs, varna mockery, or endorsing caste hierarchy |
| Dark-but-kind: "Jhoothi gawahi — silk-cotton tree pe beating (ch04:28)" | Mocking Yama / the Vedas / the Purana itself |
| Plain scholarly for red: "Slaying of a cow — Way of Yama (ch04:5)" | `lol`, slang, or memes on grave entries |

**Rule of punch:** the joke target is *your petty act* (the reader's everyday
paap). Never the victim, never a disabled person, never a god.

## 2. Severity policy

- **Green — fun allowed.** Default quiz + ticket + share. Hinglish ≤60ch question
  style, no warning needed.
- **Yellow — dark + ⚠️ gate.** Rendered with a ⚠️ marker and skippable in the
  quiz. Includes: Vaitarani-fall sins, ch05:26-27 (user-kept joke entries),
  ch05:3-11 (dark entries — each carries the stigma disclaimer: *"joke targets
  the act, never the person"*).
- **Red — solemn, Explorer 2nd-tap only.** ch04:5 grave cluster (Brahmin-slaying,
  intoxicants, cow-killing, infanticide, murder of women, embryo-killing,
  secret sins). Plain canon + scholarly `why`, **no `playful_*`**, no slang, no
  `lol`. Never in the default quiz joke card, never in share images. Lives behind
  an explicit opt-in: *"Show grave scriptural entries (no jokes, scholarly)"*.

Validator enforces: red ⇒ `playful_en == ""` **and** `playful_hinglish == ""`
**and** `tags` includes `gambhir`.

## 3. Disclaimer + privacy (renders on landing, questionnaire, every ticket)

> **Satire, not religious advice.** Inspired by the Garuda Purana (1911
> Wood/Subrahmanyam translation). Full source in `GarudaPurana/`. Nothing
> leaves your phone — your selections stay in your browser and your ticket
> link. 13+: descriptions of hell torments (gore). If fear of hell distresses
> you, this is satire, not fate — talk to someone you trust.

Short ticket footer variant:

> Satire inspired by Garuda Purana (1911). Not religious advice. Nothing leaves your phone. 🔥

## 4. Dropped-verses footnote (ch04:45-50)

> Verses ch04:45-50 (caste-framed prescriptions: Shudra studying Vedas, wearing
> the sacred thread, Brahmin consorts, etc.) are **omitted from the sin deck**.
> They encode historical varna norms we do not endorse; the full text remains
> linked in `GarudaPurana/ch04.md`. Omission is documented here, not hidden.

## 5. ch05 handling (locked)

- ch05:26-27 (abuse in-laws → leech, scold husband → louse, leave husband →
  lizard): **joke allowed**, Yellow + ⚠️ (user override of sensitivity advice).
- ch05:3-11 (murderer → consumptive, virgin-murder → leprous, false witness →
  dumb, book-thief → blind, liar → stammerer…): **kept, dark + fun with stigma
  disclaimer** (Yellow + ⚠️, `why` carries the disclaimer hint).
- All ch05 rebirth mappings live in `scholar_note` — **never ticket output**
  (V2 easter egg). Ticket shows hells + why only.
