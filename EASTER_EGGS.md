# Easter eggs

Private reference: every hidden thing on the site, how to trigger it, and where it lives. Not linked
from the site. Add a row when you add an egg.

Leaves out the Fun-mode extras you can't miss (glyph field, toggle burst, typed page titles, nav
magnify).

## Homepage terminal

Open the terminal on the home page (`/` or `~` focuses it). None of these appear in `help` or Tab
completion. Source: [terminal-engine.ts](src/pages/Home/components/Terminal/terminal-engine.ts)
(full index in its header comment).

| Type                                       | What happens                                                                                                         |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `I'm hungry` / `im hungry` / `i am hungry` | "Hi Hungry, I'm Brent." In Fun mode: "Hi Hungry, I'm the terminal!" `I'm Brent` gets "No you're not."                |
| `whoami`                                   | "full-stack engineer", or "full-snack engineer" in Fun mode                                                          |
| `make-me-a-sandwich`                       | "What? Make it yourself." (xkcd 149)                                                                                 |
| `sudo make-me-a-sandwich`                  | "Okay." Any other `sudo` gets the sudoers warning                                                                    |
| `fun`                                      | Flips the Professional/Fun toggle                                                                                    |
| `rm -rf /` (also `.`, `*`, `~`, `./*` …)   | Fake delete, then lands on the 404 page at `/dev/null`                                                               |
| `ls -a` / `tree -a`                        | Shows the hidden `.404/` and `.coffee/` folders and the dotfiles below                                               |
| `cd .404`                                  | Walks into the 404 page. `cd .coffee` walks into the teapot                                                          |
| `cat .the-game`                            | "You just lost the game."                                                                                            |
| `cat .homework`                            | Rickroll in a new tab                                                                                                |
| `cat .eyebrow`                             | Explains the line below                                                                                              |
| `cat .cheats`                              | A torn magazine page of cheat codes, with letters smudged out                                                        |
| `HESOYAM` and the other cheat codes        | Same as typing them on the page (see Cheat codes)                                                                    |
| `echo hello > .eyebrow`                    | The hero eyebrow types "hello" next (once)                                                                           |
| `try 'help'`                               | "real funny." (typing the placeholder literally)                                                                     |
| `sl`                                       | Steam locomotive chugs across the log                                                                                |
| `cowsay moo`                               | ASCII cow says it                                                                                                    |
| `fullscreen` / `fs`                        | Terminal grows to fill the screen; Esc shrinks it                                                                    |
| `cmatrix` / `matrix`                       | Fullscreen green glyph rain; any key or click exits                                                                  |
| `screensaver`                              | Starts the bouncing ~bb straight away, in either mode (see Screensaver)                                              |
| `brew coffee`                              | "418: I'm a teapot", then the teapot page. `brew tea` is fine, anything else gets refused                            |
| `curl brentbutkow.me`                      | Prints the card the real curl gets. `/coffee` answers 418, any other host fails                                      |
| `top`                                      | Lists the site's own parts as running processes. The numbers wander. Dad jokes and the glyph field are Fun mode only |
| `kill navbar` (or its number)              | Really removes that part of the site until a reload. Also `killall`, `pkill`. `brent` can't be killed                |
| `git log` / `git show` / `git blame`       | A career as commits, from the Experience page. `blame` lists each skill beside the commit that brought it in         |
| `doom`                                     | A first-person maze drawn in text, whose gold doors are pages (see Maze)                                             |
| `explode`                                  | The page comes apart into its layers (see Exploded view)                                                             |
| `grapple`                                  | A ball on a rope to hook with the mouse and throw (see Grapple)                                                      |
| `loadshedding 4`                           | The lights go out, in Fun mode only (see Load shedding)                                                              |
| `cat cv.pdf`                               | Downloads the CV (listed in Tab completion, but not in `help`)                                                       |
| `cd projects/nimble-toolbox.url`           | Projects on their own domain are `.url` link files: `cat` reads, `cd` opens                                          |

## Trophies

Earned anywhere, toasts show in Fun mode only, listed on the Achievements page in Fun mode.
Copy: [achievements/data.ts](src/achievements/data.ts). Ids: [visitor-achievements.ts](src/achievements/visitor-achievements.ts).

| Trophy                  | How                                                      |
| ----------------------- | -------------------------------------------------------- |
| The journey begins      | Turn Fun mode on                                         |
| Tourist                 | Visit every public page, the games included              |
| I'm in                  | Run any terminal command                                 |
| Like the number 404?    | Land on the 404 page                                     |
| Make up your mind       | Flip the mode toggle 10 times                            |
| Night owl               | Visit between midnight and 4am local time                |
| Hire me?                | Download the CV (home, Experience page, or `cat cv.pdf`) |
| You've got mail         | Send a message from the contact form                     |
| Smarter than a computer | Beat the computer at Othello or Tic Tac Toe              |
| Hidden in plain sight   | Hide something in an image (Image Encoder)               |
| Code breaker            | Decode a secret from an image (Image Encoder)            |
| Picasso                 | Export from ASCII Art                                    |
| Someone else's mess     | Load a preset world in Pixel World                       |
| Kaboom                  | Blow something up in Pixel World                         |
| Food inspector          | Open a recall in Recall Radar                            |
| Name and shame          | Search a company in Recall Radar                         |
| Witness                 | Watch a Gulag Sort run to the end                        |
| Escape artist           | Scroll to the closing note of Malicious UX               |
| Cheater                 | Use any cheat code in Fun mode                           |
| Right in the corner     | See the screensaver hit the corner                       |
| Completionist           | Every other trophy                                       |

## Cheat codes

GTA codes, typed blind on any page with no field focused (not in Null Space, where the letters are
game keys), or entered in the home terminal. Codes: [cheat-codes.ts](src/cheats/cheat-codes.ts).
They only work in Fun mode. In Professional a code gets a small terminal popup in the bottom corner, "This site
is too professional for cheats to work.", or the same line in the terminal, and no trophy. Both have a "Switch to
Fun mode" line to click, which also runs the cheat. In the terminal it types `fun mode && [code]`.
Switching to Professional ends whatever is running.

| Type                      | What happens                                                                   |
| ------------------------- | ------------------------------------------------------------------------------ |
| `HESOYAM`                 | GTA HUD: health fills, armour goes up, and $250,000 rolls onto the counter     |
| `TURNUPTHEHEAT`           | Two more wanted stars, with police lights down the sides of the page           |
| `BRINGITON`               | All six stars                                                                  |
| `AEZAKMI`                 | Clears the wanted level                                                        |
| `ROCKETMAN`               | A jetpack flies in and takes over from the cursor, with a trail. Again to land |
| `BIGBANG`                 | Everything on screen blows up patch by patch, then flies back together         |
| `BUBBLECARS`              | Whatever you click floats up and drops back, still clickable. Again to stop    |
| `GIVEUSATANK`             | An ASCII tank drives across once, flattening text that springs back up         |
| `ESKOM`                   | Stage 4 load shedding (see below). Again to bring the power back               |
| ↑↑↓↓←←→→ (or real Konami) | A random cheat: the first three, `ROCKETMAN`, `BIGBANG`, `GIVEUSATANK`         |

One to three stars only bring the red and blue lights. Four dim the page and send a helicopter
searchlight over it, five send two and six send three. Stars drop off one at a time, taking a
searchlight each, then the HUD fades. Money adds up until a reload.

A searchlight that passes over the mouse stops, closes in and brightens. Move slowly and it
follows, move fast and it loses you and goes back to searching. Touch never sets one off.

On a touch screen the jetpack flies to wherever you tap or drag. Under reduced motion it sits still on
the pointer with no trail, `BIGBANG` fades each patch out and back, `BUBBLECARS` fades what you
click, and the tank fades in and out where it stands. The tank picks the line with the most text on
it, above the on-screen keyboard if one is open. None of them run in Null Space.

## Favicon

The tab icon is a terminal path. Source: [src/favicon/](src/favicon/).

- **Per-page paths.** Each page has its own (`~bb` home, `~ex` Experience, `~gs` Gulag Sort, `~ot`
  Othello, `404` on the 404 page…), set by `tabIcon` in [routes.meta.ts](src/routes/routes.meta.ts).
  It types itself over when you navigate.
- **Idle animations.** After 8s on a page, a random one plays, then the path types back:
  glitch (twice as likely), `:( → :)`, `:| → :O`, blinking `o_o`, "Brent Butkow" scrolling past,
  `>>>` chevrons, a `[|]` spinner ending in `[✓]`, a chomper eating dots, an explosion, a bouncing
  ball.
- **zzz.** Switch to another tab and the icon becomes a wave of z's. Come back and the path types
  back in.
- **Mode flip.** Flipping Professional/Fun clears the path and slides a little switch across.

## Screensaver

Leave a Fun-mode page alone for 90 seconds and ~bb bounces around a black screen, over the path of the page you're on, changing colour at
every wall. It hits one of the four corners, picked at random, exactly once, 30 to 75 seconds in, which earns a trophy. Any key, click,
scroll or real mouse movement wakes the page. Source: [src/screensaver/](src/screensaver/).

It never starts by itself in Professional mode, under reduced motion, on the pages under Fun Stuff (the list of games
aside), with
a dialog open or while a field has focus. Under reduced motion the terminal command shows it standing still.

## Load shedding

Type `ESKOM` anywhere, like the other cheat codes, or `loadshedding [stage]` in the terminal, and the page goes
dark with the cursor as a torch. On a touch screen the torch goes where you tap, and with the keyboard it follows
the focus. Stages go from 1 to 8 and each adds 15 seconds. The notice is a row of eight breakers: the stage says
how many trip, and one goes back up every 15 seconds. Its generator ends it early, as does `ESKOM` again or
`loadshedding 0`. However it ends, the lights flicker on the way they went out.

It runs on the cheat codes' logic but isn't dressed as one: no "Cheat activated", no health or money, and its own
refusal in Professional ("This site is too professional for load shedding."). Fun mode only, and switching to Professional ends an outage. Off in
Null Space. It never starts by itself. Source: [src/loadShedding/](src/loadShedding/).

## Maze

`doom` in the terminal, in either mode. Walk with the arrow keys or WASD, or the buttons on a touch screen. The gold
doors are the pages in the navbar: walk up to one and press Enter, or the button that names it. The map has its own
space beside the maze. Esc leaves. Under reduced motion each press is one jump. Source: [src/maze/](src/maze/).

## Exploded view

`explode` in the terminal, in either mode, or `brent.terminal('explode')` in the browser console to do it to any page.
What is on screen comes apart into layers by how deep each part is in the page, with its tag names. Drag to turn it,
scroll or pinch to spread the layers, or use the arrow, plus and minus keys. Esc, or the `</page>` tag, folds it back together. Under
reduced motion it opens and closes at once. Source: [src/explodedView/](src/explodedView/).

## Grapple

`grapple` in the terminal, in either mode, brings out a ~bb ball; again puts it away, as do Esc and its own button. Hold the
mouse anywhere to hook the ball to it, swing it about, and let go to throw it. On a touch screen rest a finger for a
moment; a quick swipe still scrolls. Short clicks reach the page as usual. It comes along from page to page, but not into
the pages under Fun Stuff (the list of games aside) or admin. Under reduced motion it only hangs from the pointer and stays where it is left.
Source: [src/grapple/](src/grapple/).

## Two windows

Open the site in two windows side by side, both in Fun mode, and short strands of glyphs fly between
random spots in each. Move one and the
stream follows. Any number of windows join in, and so do the two
halves of a browser's split view, once the mouse has moved over one of them. Two tabs of one window don't count, since only one of them shows.
Off under reduced motion and on the pages under Fun Stuff (the list of games
aside). Nothing on the site hints at it. Source:
[src/windowLink/](src/windowLink/).

## Outside the page

- **`curl -L brentbutkow.me`.** curl, Wget and HTTPie get a text business card instead of the page. The
  `-L` follows Vercel's redirect to https; `curl https://brentbutkow.me` works without it. The build
  writes it from [curl-card.ts](src/curlCard/curl-card.ts), and [vercel.json](vercel.json) decides who gets it.
- **Browser console.** Says hello and leaves a `brent` object there: `brent.help()`, `hire()`, `cv()`,
  `joke()`, `fun()`, `cheat('CODE')` and `terminal('command')`, which runs anything the home terminal
  can except the commands that need it on screen. [src/devConsole/](src/devConsole/)
- **Printing.** In Fun mode every page prints as a till slip for the visit: the pages seen at R0.00 each, trophies, one
  plastic bag, VAT and time in store. Professional mode prints the page itself, dark on white. [src/tillSlip/](src/tillSlip/)
- **`/coffee`.** A teapot that won't make coffee, with a real HTTP 418 status on the live site. It
  shakes its head at each request, until it gives in and pours. [TeapotPage.tsx](src/pages/Teapot/TeapotPage.tsx)

## Less obvious Fun-mode extras

- **404 physics sliders.** The 404 page always has particle presets (Normal, Fly away, Bounce
  forever). In Fun mode it also gets raw Spring and Damping sliders. Easy to miss if you hit a 404
  in Professional mode. [NotFoundPage.tsx](src/pages/NotFound/NotFoundPage.tsx)
- **Malicious UX turns hostile.** Same exhibits, harder settings: the fleeing No runs from further
  away and hops further, dismissed banners come back after 8s instead of 15s, the slow Reject button
  waits 8s instead of 5s, and the "still there?" nag asks every 9s instead of 20s. `hostilityFor()`
  in [MaliciousUx/data.ts](src/projects/MaliciousUx/data.ts)
- **Footer loading line.** Every page change flashes "loading easter eggs…" (or memes, vibes, dad
  jokes, side quests…) before settling on `[process completed - exit code 0]`.
  [Footer.tsx](src/components/footer/Footer.tsx)
- **Fun notes.** Experience, Education, Projects and Fun Stuff rows get a `// comment` aside under the real copy.
  [FunNote.tsx](src/components/cards/FunNote.tsx)
- **Extra hero eyebrows.** The home eyebrow cycles through more identities in Fun mode
  (`eyebrowAlternatesFun` in [Home/data.ts](src/pages/Home/data.ts)).
