# Christmas deliveries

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
