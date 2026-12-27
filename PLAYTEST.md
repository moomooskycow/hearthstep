# One missed roof ends the run

I left Play untouched in Chrome on the previous release. The fox went into a gap, lost a heart and reappeared at 30 m. It happened again at 61 m. The jump had very little consequence. With the new rules, leaving Play or Daily untouched ends the first attempt at 26 m. Cozy still rescues every fall. A short window for a manual jump just after stepping off the edge remains.

In the recorded browser run, a well-timed delivery put the fox in position to cross the first marked gap in Evergreen. A sleigh carried it past 480 m, so the wyrm began at 564 m. Three gold dashes at 577, 651 and 663 m earned the charm. A fall at 761 m ended the run at 21,381 points. The inputs came from a script that reads the course and sends jumps and dives through the keyboard handler. The shared ghost reproduces the score. A second test reproduces a 720 m daily finish with all nine gifts.

## Current Play rules

Run `node tests/night.mjs 120 4` on Node 24. Each strategy runs on the same 120 seeds.

| Inputs | Reached 720 m | Mean distance |
| --- | ---: | ---: |
| Tap every 250 ms | 0 | 58.6 m |
| Tap every 500 ms | 0 | 181.3 m |
| Tap every 650 ms | 0 | 155.1 m |
| Mix jumps and dives blindly | 0 | 84.7 m |
| Follow bells and skip all homes | 116 | 715.6 m |
| Take available deliveries | 120 | 720 m |
| Take deliveries with variable reaction delays | 118 | 714.7 m |
| Carry chains past promising homes | 118 | 717.9 m |

A longer run with variable delays on the first 70 seeds reached 720 m 69 times, 1,440 m 54 times and 2,500 m 47 times. These automated players can read coordinates. The results show how mistakes accumulate over successive laps. Real player difficulty and repeat visits remain open questions.

An independent tester using the on-screen cues reached the 240 m change of district, then fell at 249 m and 261 m in two runs. The tester charmed the wyrm in practice at 40 m and spotted a misleading dash prompt after the gold window. The revised cue reads “Wait…”, “Dash now!” and “Late” in sequence. A missed hit is labeled “Last bell” and gives way to the next gold window.

I tested practice failure, retry and a successful charm in headless Chrome at 1280×720 using keyboard and at 390×844, 740×360 and 320×568 using emulated touch. Physical phone controls still need human playtesting.

# Earlier Christmas deliveries with rescues

The most interesting decision is visible at the first chimney. Do you dive now to get closer to a sleigh flight, or stay airborne for another bell? A seven-bell drop paid 8,300 in a browser run. On many routes the next bell is too far away to risk it.

The design drew on [Team Alto's account of keeping the controls simple](https://www.gamespot.com/articles/netflixs-newest-game-lucky-luna-surprise-drops-today-from-altos-adventure-devs/1100-6507222/) and [Derek Yu's discussion of interactions in Spelunky](https://www.gamedeveloper.com/design/how-i-spelunky-i-s-designer-set-out-to-create-complexity-with-simplicity). One extra direction lets the fox shorten a jump, stomp an enemy, deliver to a house and steer in flight.

## The same 180 endless routes through 720 m

Run `node tests/night.mjs` on Node 24. These are automated ceiling and balance checks. Scripts can inspect the next bell or landing instantly. The last two differ only in when they commit to deliveries.

| Inputs | Reached 720 m | Mean points | Mean homes | Mean longest chain |
| --- | ---: | ---: | ---: | ---: |
| Tap every 250 ms | 2 | 2,178 | 0 | 3.5 |
| Tap every 500 ms | 2 | 3,277 | 0 | 4.8 |
| Tap every 650 ms | 10 | 2,959 | 0 | 4.9 |
| Mix jumps and dives blindly | 0 | 3,020 | 2.3 | 2.4 |
| Follow bells, skip all homes | 173 | 11,787 | 0 | 6.0 |
| Take available deliveries | 178 | 21,942 | 10 | 3.8 |
| Carry a chain past promising homes | 176 | 21,441 | 7.3 | 5.6 |

The last strategy passes a chimney with a chain of two to four and another bell within 178 world pixels of that chimney. It outscored steady delivery on 69 routes. Peak scores were 34,035 for carrying a chain and 24,865 for steady delivery. Both runs were cut off at 720 m for comparison. The actual game continues.

A separate reviewer using keyboard input reached 299 m, lit four houses and caught two wreaths. Emulated touch reached a Cozy flight. A recorded precision run reached 752 m, caught six wreaths and charmed the wyrm. A replay test pins the score at 19,347. The village test earns all twelve houses on one course with different decisions over three runs.

The opening still repeats to teach the first delivery. The village is finite and a practiced player can recognize the course patterns. Whether real players return after earning the trail remains open. These sessions used headless Chrome, with no physical phone or human retention study.

# Earlier playtest of the one-button courses

The original bell bounce was a great first discovery. After a few runs the obvious move was to keep pressing. A three-bell rush protected the fox even from falling, so an accurate bell chaser spent two thirds of a typical run protected. Even leaving Cozy untouched earned the first scarf. Breaking a distance or chain record could still lead to the same points-deficit message.

The best surprise came while racing a shared run. Seeing one fox drop while the other kept flying showed exactly where their choices diverged. That moment now happens on a solo retry. The scorecard also points to a specific missing present. If a gift is low, try passing under a bell you hit last time.

## What changed in the runs

We used scripted keyboard and touch play in headless Chrome, including small portrait and landscape screens. We also ran both course generators on the same 180 seeds per input strategy. The table counts finishes of the 720 m daily course. Reproduce it with `node tests/balance.mjs` on Node 24.

| Press strategy | Original | Revised |
| --- | ---: | ---: |
| Every 250 ms | 41 | 24 |
| Every 500 ms | 58 | 26 |
| Every 650 ms | 20 | 37 |
| Irregular intervals from 160 to 690 ms | 37 | 18 |
| Jump near edges or coal, dash at every available bell | 175 | 53 |
| Also use an available dash to recover over a gap | 180 | 180 |

The different generators produce different roofs from the same seeds. Raw points also changed with the scoring rules. Neither is a direct measure of enjoyment. The scripts with perfect information can react instantly. Their completion rates show what is possible. A new player’s chances are still an open question.

The strongest score and the fullest gift bag came from different decisions. On the December 17 route a recorded run finished with all nine presents, three hearts and 11,695 points. Across the seed set a script tuned to the gold timing window earned 15,128 points on average and picked up 6.3 gifts. Another check varied takeoff and dash timings over 32 consecutive daily courses from December 17 through January 17. All nine positions could be collected across retries on each course.

## What still wears thin

Some steady rhythms still work well, especially 650 ms. The first scarf remains easy to earn. Three districts and a small set of rooftop patterns are strongest in short sessions. There is no human playtest or return-rate data here. The next useful observation would be whether someone who misses a low gift can work out how to get it on the next try without an explanation.

## Live Feel on 27 December 2026

[Release #7](https://github.com/moomooskycow/hearthstep/pull/7) merged `f59c96e` as `07b6063`. Both [health](https://hearthstep.mistystep.io/api/health) and [version](https://hearthstep.mistystep.io/version.json) reported that merge during the check. The live homepage and its 19 assets matched the release build byte for byte.

Five Chrome 151 probes on [the public game](https://hearthstep.mistystep.io/) passed. Each used a fresh profile, a cold visit, a warm visit and five seconds of observation after the click. Times are in milliseconds. Feedback measures the first visible state change detected in the page. The frame column records when Chrome next ran the animation callback.

| Control | Cold first byte | Warm first byte | Feedback | Frame |
| --- | ---: | ---: | ---: | ---: |
| Play | 52 | 18 | 72.6 | 84 |
| Daily Run | 55 | 19 | 58.6 | 173 |
| Cozy | 61 | 36 | 72.4 | 80 |
| Play repeat | 47 | 21 | 73.5 | 84 |
| Daily Run repeat | 45 | 52 | 60.4 | 69 |

The first Daily Run frame triggered the only warning. All 12 scripts started before the first script response. All 19 assets had one-year immutable caching and returned 304 on conditional requests. Chrome made zero warm asset requests. No click reloaded the page or moved the scroll position. Separate desktop and emulated touch sessions covered Pause, Retry, Home, Wyrm practice and all three published races. Physical phones were outside this check.

To repeat, compare the deployed SHA with the merged revision before and after each run. From Supercortex on Node 24, run `node scripts/live-feel-probe.mjs https://hearthstep.mistystep.io/ --selector '#play'`. Use `[data-do=daily]` and `[data-do=cozy]` for the other controls.

### Frame pacing on 27 December 2026

The live game at `07b6063` reproduced the stalls in headless Chrome 151. In five seconds of Cozy at 390×844 and 3× pixel density, Chrome reported 46 long animation frames starting after the click. That filter excluded the frame containing the click itself. All had zero blocking duration. The median game callback took 3.2 ms. With the same SwiftShader backend and no CPU slowdown, two local runs of the original game recorded 63 and 64 long animation frames. Two runs with the roof and viewport cache (`2331129`) recorded 19 and 24. These counts depend heavily on the software graphics backend and cannot predict phone performance.

For a local comparison, use a fresh profile for each run, emulate touch at the same size, disable GPU acceleration and apply 4× CPU slowdown. Tap Cozy and let it run untouched for five seconds. Cozy keeps animating through a missed jump. Measure entry and exit of the game callback with `performance.now()` and separately count consecutive animation timestamps more than 50 ms apart. Alternate builds to check order effects.

| Run | Game callbacks | Median time in callback | Gaps over 50 ms |
| --- | ---: | ---: | ---: |
| Original | 261 | 7.9 ms | 2 |
| Cached roofs and viewport | 271 | 4.4 ms | 2 |
| Cached roofs and viewport | 276 | 4.7 ms | 2 |
| Original | 231 | 7.7 ms | 4 |

Both updated runs still had a gap of at least 150 ms between the first two timestamps. In Play and Daily, opening the result dialog also forced layout at the end of the run. Keep that transition separate from continuous play when profiling. On physical Android Chrome and iPhone Safari, repeat the paired runs in both orders, record the device and refresh rate, and check a delivery and a paused rotation. Neither handset was available for this check.

In a separate live versus local build check at 4× slowdown, the median callback fell from 7.4 to 4.9 ms with one gap over 50 ms in each run. At 6×, the median fell from 11.6 to 7.5 ms but gaps over 50 ms rose from four to seven. Each setting had one pair. The improvement in game work was more consistent than the change in frame spacing.

### Following the first tap

Including the frame that spanned the tap exposed another delay. With a fresh profile, creating the Web Audio context took 16–82 ms in four instrumented local starts at 4× and 6× slowdown. A trial that prepared sound on pointer-down introduced long frames during the press, so sound still starts on activation. The browser can now draw the common first roof during idle time on the home screen. Immediate starts and browsers without idle callbacks draw it on demand.

The final comparison used the same five-second Cozy procedure on live `5802ac8` and the local asset build. Each row shows both runs in order, using the nearest rank for the median.

| CPU slowdown | Build | Game callbacks | Median time in callback | Gaps over 50 ms |
| --- | --- | ---: | ---: | ---: |
| 4× | Live | 256, 263 | 8.3, 7.7 ms | 1, 2 |
| 4× | Local | 292, 291 | 5.1, 5.0 ms | 1, 1 |
| 6× | Live | 171, 178 | 12.7, 12.4 ms | 6, 4 |
| 6× | Local | 250, 253 | 7.3, 7.3 ms | 2, 2 |

Chrome reported one long animation frame in each run, spanning the initial tap. All gaps over 50 ms in the four local runs occurred during the first second. This small sample does not establish a consistent improvement in tap latency. Physical handset profiling remains unverified.
