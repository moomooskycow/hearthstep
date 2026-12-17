# How far can a metronome get?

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
