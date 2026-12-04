# Audio never reaches our server

The laptop's browser sends microphone audio straight to the speech vendor using a short-lived key; our server and database only ever handle text. We chose this because the founding rule of the tool is that no audio is stored, and because relaying an 8-hour stream through hosted functions gets cut off after a few minutes.

## Consequences

Two exceptions were accepted knowingly on 2026-12-04:

- **Network outage.** While the connection is down, the laptop holds all the audio in memory (never on disk), sends it once reconnected, then discards it. This stretches "no audio saved", and was chosen so that no speech is lost during an outage of any length. If the tab or laptop dies during the outage, that audio is gone and the Transcript shows a Gap.
- **Pilot clip.** One 10–15 minute clip of a real board Meeting is recorded once, with the participants' agreement, to compare speech engines on identical audio. It is deleted after the comparison.

Speaker labels can only come from the live engine, since there is no audio to analyse afterwards.
