# Changelog

## v0.5.0 - 2026-12-29

- Credits links to the game's code, its license and what it's made with, each in a new tab
- For sites: your logo goes on the credits page, with `credits-logo` and `credits-logo-dark`. `byline-logo` and `byline-logo-dark` are gone

## v0.4.1 - 2026-12-24

- On a phone held sideways, the board is much bigger, with the score and buttons beside it
- For sites: the game fires `startopen` and `startclose` as its start screen opens and closes, so your page can make room for the play

## v0.4.0 - 2026-12-24

- The board fills a big screen, in the middle, with larger buttons and text, and it's sharper on dense screens
- The right edge of the board is no longer cut off when the game is narrow, such as on a phone
- Credits links to the music and its license. For sites: the release has a `CREDITS.md` with the same

## v0.3.1 - 2026-12-23

- After you switch away, the game waits on a pause screen until you press Resume, so Timed doesn't run on before you're ready
- For sites: set `byline` or `byline-logo` to put your name or logo on the start screen. It no longer says who made the game, which is under Credits

## v0.3.0 - 2026-12-22

- A new start screen, with blocks falling behind it and Play in the middle. It remembers the mode you chose last. High scores, how to play and credits open inside it
- With a saved game, Play becomes Resume. New Game is under it, and your saved game is kept until you press Play

## v0.2.2 - 2026-12-22

- For sites: removing the game from the page also stops its music and other audio
- For sites: removing the game from the page saves the run and stops it, and the game can be put back, where it offers to resume
- For sites: two of the game on one page both keep their styles
- Cascade: closing the page before a follow-up pops no longer loses it. It pops when you resume
- Cascade: clicking something that can't pop while blocks are falling no longer cancels the follow-up

## v0.2.1 - 2026-12-21

- The game has its own icon for browser tabs and home screens

## v0.2.0 - 2026-12-21

- High scores for everyone, this week and all time, in every mode but Sandbox and Infinite, on sites that keep them. Enter three initials when you make a table
- A High Scores button on the menu, and the end of a game lists your ten best rather than five
- The game starts and plays when the browser blocks storage. It just doesn't remember saved games, high scores or settings
- The volume slider on a site around the game should now work on iPhones and iPads, where it could only mute

## v0.1.1 - 2026-12-20

- On a page with other things on it, the menus cover only the game, so the rest of the page can still be clicked

## v0.1.0 - 2026-12-20

- A site around the game can set the music and the sound effects apart, and the game's own toggles step aside for it
- For sites: the game is an element, `<blocks-4-gina>`, to put straight into a page, and its volumes are set with attributes

## v0.0.4 - 2026-12-20

- README, license and screenshot come with the release

## v0.0.3 - 2026-12-20

- A page around the game can set its volume

## v0.0.2 - 2026-12-19

- Release builds

## v0.0.1 - 2026-12-19

First release.
