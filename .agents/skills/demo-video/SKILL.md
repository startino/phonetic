---
name: demo-video
description: Record a narrated feature demo video from the live site. Use when the operator asks for a demo, a walkthrough video, a feature recording, proof of a shipped feature on video, or a video for the co-founder.
user-invocable: true
metadata:
  station-approval-adr: ADR-S0371
  station-approval-grill: GRILL-S0165#Q0001
---

# Demo video

Record the real product on the live site. Explain it in plain words. Prove each claim on screen.

The scripts in `scripts/` run with Node and Playwright from the project's `web/node_modules`. The worked example in `examples/` is the GTM Bud Cal.com demo. Copy it and change it.

## Inputs to collect first — ADR-S0371; GRILL-S0165#Q0001

1. Read the Item brief and the shipped change. List each capability the video must prove.
2. Read `/shared/station/AUTH.md` for the test account. Use a test customer, never a real one.
3. Pick the narrator voice. For GTM Bud use the sender voice profile of the operator in `senderVoiceProfiles` on Stable, model `eleven_v4`.
4. Read `ELEVENLABS_API_KEY` from the Stable Convex environment into a private file. Delete that file when the video is done.
5. Pick the brand file in `brands/`. Add a brand file for a product that has none. Use the product's own colors, font and logo, not the Station theme.

## Steps — ADR-S0371; GRILL-S0165#Q0001; ADR-S0373; GRILL-S0165#Q0003; GRILL-S0165#Q0004; GRILL-S0165#Q0005; GRILL-S0165#Q0006

1. Write a screenplay before recording or generating narration. List the audience, release window, user tasks, and requested examples.
2. Structure the review draft as short prose beats under clear chapter headings. Organize each chapter around a complete user task, from its starting need to its outcome. Keep individual actions within that task. Describe what the narrator explains and demonstrates. Define each new concept before a later beat uses it. Introduce related concepts together, then explain and demonstrate each in turn.
3. Make Chapter 1 a diagram-only introduction to the concepts needed for the rest of the video. Include a product demonstration in every later chapter. Start each later chapter with a short diagram explanation, then demonstrate its complete user task. Use a concrete example across connected beats. Keep most screen time on the product demonstration.
4. Include each requested example and its complete demonstration in the prose beats. State what the viewer learns from each comparison. Keep individual clicks, timings, exact narration, and verification details in the later recording plan.
5. Check the required controls and data before review. Mark unavailable data and uncertain labels explicitly. An empty table proves navigation only; it cannot prove a populated comparison.
6. Present the complete screenplay to the Operator. Revise it together until the Operator agrees to recording. Keep unresolved shots visible during review.
7. After screenplay agreement, expand its beats into a recording plan with exact narration, actions, visible results, and shot IDs. Derive `narration.json`, `cards.json`, `footer.json`, and the recording script from that plan. Split narration at action boundaries.
8. Use `humanClick` and `typeSlow` for each click and keystroke. Mark the state before each action, its visible result, and its end.
9. Wait for a fully loaded page before each action. Record the action and its result together. Align the spoken instruction with the visible click, typing, or hover.
10. Run the recording against the live site with `DRY=1` first. Inspect every action and result before the real take.
11. Write the animated diagrams in `remotion/src/`. Render them into `scenes/` with `remotion/render.sh`.
12. Run `scripts/narrate.sh`, `scripts/render-cards.mjs`, and `scripts/assemble.py` with `plan.json`. Keep each result visible while its narration explains it. Revise timing when narration outlasts the relevant action. A frozen frame cannot cover later steps.
13. Watch every shot with its narration. Confirm every requested example, visible action, result, and transition against the screenplay. Check caption timing and the audio level.
14. Publish the 960 px encode as an Artifact with relative file paths. Report any agreed demonstration that remains incomplete.

## Rules of the video — ADR-S0371; GRILL-S0165#Q0001

Record the live Stable site. A local or preview build is not proof.

Show the result of each action on screen before the narration moves on.

Keep every explanation card in plain words for a non-technical viewer.

Use the recorded take as the single source for all clips. Cut by marks, never by guessed timestamps.

Delete test data the recording created when the Item ends.

## Show the full flow and the mechanism — ADR-S0371; GRILL-S0165#Q0002; ADR-S0373; GRILL-S0165#Q0003

Show the complete flow from each side: what the admin does, and what the customer and the end user see. Complete one real action in the test account when the proof needs it, for example one booking.

Identify each screen you cannot record during screenplay review. Agree any reconstruction with the Operator. Label it as a reconstruction. A reconstruction does not prove that the live action succeeded.

Explain each rule with a worked example in the opening diagram. Then demonstrate how the viewer uses that rule in the product. Show the inputs, each step with its result, and the outcome.

Include a technical explanation when it helps the audience understand the task. Agree its place in the screenplay. Keep the language plain.

Burn captions into the video.
