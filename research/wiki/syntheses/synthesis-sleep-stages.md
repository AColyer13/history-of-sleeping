---
slug: synthesis-sleep-stages
title: "Synthesis: sleep stages"
kind: synthesis
wiki_status: LEGACY-UNVERIFIED
raw_file: missing
claims: [F021, F022, F023, F024]
---

# Synthesis: sleep stages

**Wiki status: LEGACY-UNVERIFIED.** This page records legacy ledger provenance from `findings.tsv` and `findings-log.md`. No file in `raw/` was opened. This page is not a KEEP.

This page files brief question 4, sleep stages. The legacy ledger records no contested pair on these rows. F024 is labeled dropped in the ledger. That label is provenance, not a new DROP ruling.

## Supersession

No ledger row for this question carries a supersedes id. This page marks nothing SUPERSEDED.

## Gap

`research/raw/` has no file for these rows. Wiki status stays LEGACY-UNVERIFIED until a human deposits the primary source and an ingest reopens it.

## Legacy rows

### F021

- Legacy status: kept
- Legacy tier: tier1-primary
- Legacy cycle: 4
- Legacy question: 4
- Wiki status: LEGACY-UNVERIFIED
- Legacy URL: <https://www.neumosur.net/files/grupos-trabajo/suenio/AASM-Manual-2012.pdf>
- Legacy locator: Berry and colleagues for the AASM, Version 2.0 (2012), General Scoring of Sleep Stages, rules 1-2 and Note 1
- Legacy note: This is the 2012 rules text. Later AASM versions exist; their full staging chapters were not the text scored here.
- Remote reading, 2026-11-10, on [[src-aasm-manual-2012]]: Version 2.0, General Scoring of Sleep Stages. W053 KEEP, 30-second sequential epochs, the stage with the greatest portion wins, and stages are W, N1, N2, N3, and R. Note 1 says N3 is slow-wave sleep and replaces stages 3 and 4; this PDF spells the name "Rechtschatten." W054 KEEP, N3 is at least 20 percent of the epoch at 0.5–2 Hz and greater than 75 µV over the frontal regions, and definite stage R requires low-amplitude mixed-frequency EEG, low chin tone, and rapid eye movements. Sawtooth waves are not required. Later manuals were not opened. F021 is not promoted. `raw/` is empty.

### F022

- Legacy status: kept
- Legacy tier: tier1-primary
- Legacy cycle: 4
- Legacy question: 4
- Wiki status: LEGACY-UNVERIFIED
- Legacy URL: <https://www.neumosur.net/files/grupos-trabajo/suenio/AASM-Manual-2012.pdf>
- Legacy locator: AASM Manual Version 2.0 (2012), sections Scoring Stage W, N1, N2, N3, and R
- Legacy note: K-complexes in this text last at least 0.5 seconds. Sawtooth waves support stage R but are not required. Continuation rules for N2 and R are longer than this sentence and were read in the same sections.
- Remote countercheck, 2026-11-06, on [[src-aasm-manual-2012]]: not a KEEP. Audit flag retained and confirmed: omitted conjugate. Version 2.0 stage W rule 3c says "Irregular, conjugate rapid eye movements associated with normal or high chin muscle tone." F022's wake clause drops "conjugate." The stage R definition in that PDF, and F022's stage R clause, both keep it.

### F023

- Legacy status: kept
- Legacy tier: tier1-primary
- Legacy cycle: 4
- Legacy question: 4
- Wiki status: LEGACY-UNVERIFIED
- Legacy URL: <https://doi.org/10.1126/science.118.3062.273>
- Legacy locator: Science 118, no. 3062 (4 September 1953): 273-274; text read in the 2003 reprint at https://teams.semel.ucla.edu/sites/default/files/sleep/pdf/53%20aserinsky%20kleitman%20reprint.pdf
- Legacy note: The reprint header says the Science paper is abstracted/excerpted. The results paragraphs with these counts are present. Respiratory rate was 16.9 per minute during eye motility versus 13.4 during stillness, p less than 0.001, in a separate series of 14 subjects.
- Remote countercheck, 2026-11-06, on [[src-aserinsky-kleitman-1953]]: not a KEEP. science.org PDF fetch returned HTTP 403. A Science.org download of Vol. 118, 4 September 1953, pp. 273-274, was opened and is not the 2003 excerpt. It contains F023's counts: 20 of 27 dream reports, 19 of 23 failures of recall, p less than 0.01, mean sleep 7 hr, first pattern mean 3 hr 14 min, duration mean 20 min, second period mean 2 hr 16 min after the first. Audit flag retained as history: original Science unverified though excerpt matched. The counts in the original-page text match the excerpt. The row is still not a wiki KEEP.

### F024

- Legacy status: dropped
- Legacy tier: tier1-primary
- Legacy cycle: 4
- Legacy question: 4
- Wiki status: LEGACY-UNVERIFIED
- Legacy URL: <https://doi.org/10.1126/science.118.3062.273>
- Legacy locator: Science 118 (1953): 273-274, uninterrupted-sleep series
- Legacy note: A later textbook interval is not this paper's result. The authors also wrote that an eye-movement period "first appears about 3 hr after going to sleep" and "recurs 2 hr later," which is their summary of the means above, not a fixed 90-minute clock.
- Remote reading, 2026-11-10, on [[src-aserinsky-kleitman-1953]]: Science 118 (4 September 1953): 273–274. W055 KEEP, 10 sleepers in 14 experiments, 20 of 27 awakenings during eye movements gave a detailed dream, usually visual, and 19 of 23 awakenings during stillness gave no recall, p less than 0.01. In 11 subjects and 16 uninterrupted nights, mean sleep was 7 hours; the first rapid-eye-movement pattern began a mean of 3 hours 14 minutes after bed, lasted a mean of 20 minutes, and the second began a mean of 2 hours 16 minutes after the first. W056 DROP, that interval is not a 90-minute cycle. The authors call the chi-square test inadequate. F023 and F024 are not promoted. `raw/` is empty.

## Related

- [[concept-sleep-stages]]
- [[src-aasm-manual-2012]]
- [[src-aserinsky-kleitman-1953]]
- [[entity-american-academy-of-sleep-medicine]]
- [[entity-eugene-aserinsky]]
- [[entity-nathaniel-kleitman]]
