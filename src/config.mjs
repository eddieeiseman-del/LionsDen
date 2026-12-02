// Public product facts. Change `origin` to your deployed URL.
export const SITE = {
  name: "Nittillion",
  tagline: 'THE DAILY WALK',
  origin: 'https://nittillion.example.com',
  repository: '',
  description: "Nittillion is an unofficial Penn State daily trivia game. Seven prompts, 25 seconds each. Rare answers take you farther across campus.",
  title: "Nittillion — Daily Penn State Trivia",
  disclaimer: 'An unofficial fan project. Not affiliated with, endorsed by, or sponsored by The Pennsylvania State University.',
  // Day 1 of the rotation. Each later date advances one day through src/puzzles.mjs and wraps around.
  launchDate: '2026-11-28',
  rounds: 7, previewSeconds: 3, answerSeconds: 25, maxScore: 700, feetPerPoint: 10,
};
