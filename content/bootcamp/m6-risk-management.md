=== MODULE
position: 6
title: Risk Management
summary: Protecting capital first: sizing, stops and risk-to-reward thinking.

=== LESSON
title: Why risk comes first
summary: Losses and recoveries are not symmetrical. See the arithmetic of losses, what risk of ruin means, and why staying in the game matters more than being right.
minutes: 7

Most beginners ask where to buy. A more useful first question is how much you could lose if you are wrong. Risk management is the set of rules that answers that question before a trade exists. It comes first because no method, however good, helps if a few losses take you out of the market.

## The arithmetic of losses

Losses and recoveries are not symmetrical. When your capital falls, you need a larger percentage gain just to get back to where you started, because the gain is calculated on a smaller amount.

Suppose your capital is ₹1,00,000 (an example figure only) and it falls 50% to ₹50,000. To get back to ₹1,00,000 you need to make ₹50,000 on ₹50,000. That is a 100% gain.

Recovery gain % = Loss % ÷ (100 − Loss %) × 100

For example, a 20% loss needs 20 ÷ 80 × 100 = 25%. The gap widens quickly:

- A 10% loss needs about an 11% gain.
- A 20% loss needs a 25% gain.
- A 25% loss needs about a 33% gain.
- A 50% loss needs a 100% gain.
- A 75% loss needs a 300% gain.

Small losses need only slightly larger gains to recover. Large ones need very large gains. Everything in this module is about keeping each loss small enough that this arithmetic never turns against you.

## Risk of ruin

Risk of ruin is the chance that losses shrink your capital to the point where you can no longer trade sensibly, or have to stop altogether. You cannot remove it, but the amount you risk on each trade is the part of it you control most directly.

Losing streaks happen even with a sound method (Module 7 looks at why). Here is what a streak of eight losses in a row does to the same ₹1,00,000 under three risk plans, each risking a fixed amount per trade:

- Risking ₹1,000 a trade (1%): capital falls to ₹92,000. A gain of about 8.7% recovers it.
- Risking ₹5,000 a trade (5%): capital falls to ₹60,000. A gain of about 67% is needed.
- Risking ₹10,000 a trade (10%): capital falls to ₹20,000. A gain of 400% is needed.

The streak is identical in all three cases. Only the size of each loss changed. This is why the challenge rules cap risk at 1% of your challenge capital per trade: a bad run stays a setback rather than an ending.

## Why survival beats being right

It is natural to judge a trade by whether you were right. But being right often is not the same as doing well. A trader can be right on most trades and still lose overall if the occasional loss is large. Another can be wrong more often than right and still hold up, because losses are kept small and winners are allowed to reach their targets. Lesson 4 shows the arithmetic behind this.

Surviving also buys you time to learn. Every trade in the challenge is a lesson: a plan, an outcome and a review. A small loss costs a little and teaches you something. A large loss can end the learning altogether.

Habits that follow from this:

- Decide the maximum loss before you think about the possible gain.
- Accept losses as a normal cost of the activity, not a sign that the method is broken.
- Never add to a losing position to win the money back faster.
- Treat protecting capital as the first job on every trade.

## Key takeaways

- Losses need larger gains to recover: a 50% loss needs a 100% gain.
- Risk per trade, more than anything else, controls how much damage a losing streak does.
- The 1% cap keeps a bad run survivable.
- Staying in the game is what gives you time to learn.

=== LESSON
title: Placing a stop-loss that makes sense
summary: Put the stop-loss where your trade idea is proven wrong, allow for normal volatility, avoid arbitrary percentages and round numbers, and know how gaps can skip past it.
minutes: 8

A stop-loss is a price, decided before entry, at which you exit a losing trade. Its job is not to cap the loss at a number you like. Its job is to get you out when the reason for the trade no longer holds. Where you place it decides your risk per share, and from that your position size (Lesson 3).

## Start with structure

A structure-based stop goes just beyond the level that invalidates your idea. If you buy because price is holding above a support zone, the idea is wrong if price closes back below that zone. So the stop goes below the zone, not above it and not inside it.

Common reference points for a buy trade:

- Below the most recent swing low, a trough with higher prices on both sides.
- Below a support zone you marked in advance (Module 4).
- Below the invalidation level of a chart pattern, such as the right shoulder low or the flag's low (Module 5, Lesson 4).

Then check whether a realistic target still gives at least 1:2. If it does not, the trade does not fit. Never move the stop closer just to make the numbers work: a stop placed inside normal price movement gets hit without proving anything wrong.

## Allow for volatility

Volatility is how much a price typically moves. A stock that swings ₹20 in a normal day needs more room than one that moves ₹3.

A common measure is the Average True Range (ATR). The true range of a candle is the largest of three distances: high to low, the previous close to the high, and the previous close to the low. The ATR averages this over a set number of candles, often 14. Most charting platforms show it, so you do not need to calculate it by hand.

The idea is simple. A stop that sits less than one typical candle's range from your entry can be hit by ordinary noise. Many traders add a buffer beyond the structural level, sized as a fraction of the ATR.

### Worked example

Stock A trades near ₹470. You have marked support at ₹452 to ₹455, and the 14-day ATR is about ₹8.
A stop at ₹460 sits above the support zone, so it would be hit before the idea is proven wrong.
A stop at ₹451 is under the zone, but only ₹1 beyond it, an eighth of a typical day's range.
A stop at ₹448 sits below the zone with a buffer of half the ATR. This is the more sensible choice.
With an entry at ₹470, the risk is ₹22 per share, and a 1:2 target would need to be at least ₹514 (₹470 + 2 × ₹22). If clear resistance sits at ₹495, the trade does not qualify.

## What to avoid

### Arbitrary percentages

A rule such as "always 2% below entry" ignores the chart. On a quiet stock it may be wider than needed; on a volatile one it may sit inside normal daily swings. The share of your capital at risk is controlled by position size, not by the distance to the stop.

### Obvious round numbers

Prices such as ₹500 or ₹1,000 attract many orders, and price often probes a little beyond them before turning. If support is at ₹500, a stop at exactly ₹500 is exposed to that probe. Placing it slightly further away, say at ₹496, is usually more sensible.

### Forgetting gaps

A gap is when a stock opens well away from the previous close, often after news released outside market hours. A stop-loss is not a guaranteed exit price. Suppose you bought 45 shares of Stock A at ₹470 with the stop at ₹448, a planned risk of 45 × ₹22 = ₹990. If the stock opens the next morning at ₹436, the stop cannot fill at ₹448. A stop-loss market (SL-M) order would exit near the opening price, while a stop-loss limit (SL) order might not fill at all if price is already below its limit (Module 1 covers both order types). Exiting at ₹436 means a loss of 45 × ₹34 = ₹1,530.

Gaps cannot be prevented, only respected. That is one more reason to keep each planned loss small and to check the events calendar before holding a position overnight (Module 8).

## Key takeaways

- Place the stop just beyond the level that proves your idea wrong.
- Allow for normal volatility; the ATR gives a sense of a typical candle's range.
- Avoid fixed percentages and stops sitting exactly on round numbers.
- Gaps can fill a stop at a worse price, so an actual loss can exceed the planned risk.

=== LESSON
title: Position sizing
summary: Turn your risk limit into a share quantity with one formula, round down every time, and check that you can pay for the position in full without leverage.
minutes: 9

Position sizing decides how many shares to buy. It is where your risk limit becomes a real number. The stop-loss comes from the chart (Lesson 2); the quantity comes from arithmetic. You never move the stop to fit a bigger position.

## The formula

Quantity = (Capital × Risk %) ÷ (Entry − Stop-loss)

Capital is your challenge capital. Risk % is the most you plan to lose on one trade, at most 1% under the challenge rules. Entry − Stop-loss is your risk per share. The capital figures below are examples for the arithmetic, not suggestions.

### Example 1: a standard trade

Capital: ₹1,00,000. Risk at 1%: ₹1,000.
Stock A: entry ₹480, stop-loss ₹468. Risk per share: ₹12.
Quantity = 1,000 ÷ 12 = 83.33, rounded down to 83 shares.
Actual risk: 83 × ₹12 = ₹996.
Position value: 83 × ₹480 = ₹39,840, well within the capital.
A 1:2 target is ₹480 + ₹24 = ₹504, a planned reward of 83 × ₹24 = ₹1,992.

### Example 2: a wider stop

Capital: ₹60,000. Risk at 1%: ₹600.
Stock B: entry ₹212, stop-loss ₹197. Risk per share: ₹15.
Quantity = 600 ÷ 15 = 40 shares.
Actual risk: 40 × ₹15 = ₹600. Position value: 40 × ₹212 = ₹8,480.

A wider stop means fewer shares. The rupee risk stays the same, which is the point.

### Always round down

The formula rarely gives a whole number, so always round down. Rounding 83.33 up to 84 in Example 1 would make the risk 84 × ₹12 = ₹1,008, just over the limit. It looks trivial, but a rule you bend a little is easier to bend a lot later.

If the formula gives less than one share, the trade does not fit your capital. With capital of ₹30,000 (risk ₹300) and a stop ₹350 away, 300 ÷ 350 = about 0.86. Rounded down, that is zero shares: skip the trade.

## Check that you can afford it

The formula controls risk, not cost. A very tight stop can produce a position larger than your capital.

### Example 3: when the formula asks for too much

Capital: ₹60,000. Risk at 1%: ₹600.
Stock C: entry ₹1,250, stop-loss ₹1,245. Risk per share: ₹5.
Quantity = 600 ÷ 5 = 120 shares.
Position value: 120 × ₹1,250 = ₹1,50,000. That is more than the capital.

The challenge allows no margin or leverage, so you can only buy what you can pay for in full. Buying 48 shares would use every rupee (48 × ₹1,250 = ₹60,000) and leave nothing for charges, so 47 shares is the practical maximum: 47 × ₹1,250 = ₹58,750. Actual risk: 47 × ₹5 = ₹235, below the limit, which is allowed. Your broker's contract note shows what the charges on each trade actually were.

Also question the stop. ₹5 on a ₹1,250 stock is only 0.4% away, which may well sit inside normal movement (Lesson 2). A stop that tight can simply be hit by ordinary noise.

### A quick checklist

- Risk per share = Entry − Stop-loss.
- Quantity = Risk amount ÷ Risk per share, rounded down.
- Position value = Quantity × Entry, which must fit within your capital with room for charges.
- Actual risk = Quantity × Risk per share, which must not exceed 1% of your capital.

## Try it

In the Trading Lab, plan three practice trades with different stop distances. Work out the quantity for each before placing the stop-loss and target orders, and confirm both the actual risk and the position value. When you log a challenge trade in the Challenge log, record the quantity calculation alongside the plan.

## Key takeaways

- Quantity = (Capital × Risk %) ÷ (Entry − Stop-loss).
- Always round down; if the result is below one share, skip the trade.
- Check that the position value fits your capital without leverage, with room for charges.
- The stop comes from the chart; the size comes from the arithmetic.

=== LESSON
title: Reward-to-risk and expectancy
summary: Measure trades in R, see how win rate and reward-to-risk work together, find the breakeven win rate, and see why a 1:2 minimum makes the challenge survivable.
minutes: 9

A single trade tells you very little. What matters is how a series of trades adds up. Two ideas help you think about that: R-multiples and expectancy.

## Thinking in R

R is the amount you planned to risk on a trade, in rupees. If you plan to risk ₹1,000, then 1R = ₹1,000, and every result can be written as a multiple of R:

- Stopped out at the planned stop: −1R.
- Target hit on a 1:2 plan: +2R.
- Exited early with a gain of ₹500: +0.5R.
- A gap through the stop that costs ₹1,500: −1.5R.

R lets you compare trades of different sizes and prices on equal terms. It also shows at a glance when a loss was bigger than planned.

## Win rate, reward-to-risk and expectancy

Win rate is the share of your trades that end in a gain. Reward-to-risk compares the size of a typical win with the size of a typical loss. Neither tells you much on its own.

### Breakeven win rate

The breakeven win rate is the win rate at which wins and losses cancel out:

Breakeven win rate = Risk ÷ (Risk + Reward)

- At 1:1, breakeven is 1 ÷ (1 + 1) = 50%.
- At 1:2, breakeven is 1 ÷ (1 + 2) = about 33%.
- At 1:3, breakeven is 1 ÷ (1 + 3) = 25%.
- Risking ₹2 to make ₹1, breakeven is 2 ÷ (2 + 1) = about 67%.

These figures are before brokerage and charges, which push the real breakeven a little higher. Your contract notes show what your trades actually cost.

### Expectancy

Expectancy is the average result per trade that a set of trades works out to, given the win rate and the sizes of wins and losses:

Expectancy = (Win rate × Average win) − (Loss rate × Average loss)

Enter the average loss as a positive number. Working in R keeps it simple. The two sets below are hypothetical numbers for the arithmetic, not a forecast.

Set 1: 10 trades, 4 winners at +2R and 6 losers at −1R.
Expectancy = (0.4 × 2) − (0.6 × 1) = 0.8 − 0.6 = +0.2R per trade.

Set 2: 10 trades, 6 winners at +0.5R and 4 losers at −1R.
Expectancy = (0.6 × 0.5) − (0.4 × 1) = 0.3 − 0.4 = −0.1R per trade.

Set 2 wins more often and still comes out behind, because its wins are too small to cover its losses. A high win rate is not a goal on its own.

Two cautions. Expectancy is only as reliable as the number of trades behind it, and 30 trades is a small sample: results over a month can differ a lot from any average just by chance. And charges reduce every result, so a small positive expectancy on paper can disappear in practice.

## Why 1:2 makes the challenge survivable

The 1:2 minimum lowers the win rate you need to break even to about one trade in three, before costs. You can be wrong on two trades out of three and still roughly break even. Combined with the 1% cap, a run of losses costs a limited amount: ten losses in a row at 1% of challenge capital cost about 10%: a setback, not an ending.

This is not a promise of any result. A 1:2 plan only helps if the target is realistic on the chart, the stop is honest and you let each trade reach one or the other instead of exiting on impulse. Recording every result in R in the Challenge log makes it easy to see whether that is what you actually did.

## Key takeaways

- 1R is your planned risk; measure every result as a multiple of it.
- Breakeven win rate = Risk ÷ (Risk + Reward): about 33% at 1:2, before costs.
- Expectancy combines win rate with the size of wins and losses; a high win rate alone is not enough.
- The 1:2 minimum and the 1% cap together keep the challenge survivable while you learn.

=== QUIZ
title: Risk Management check
description: Five questions on this module. One correct answer each.

Q: An account falls from ₹80,000 to ₹60,000. What percentage gain is needed to get back to ₹80,000?
A: 25%
A*: About 33%
A: 20%
A: 50%
E: The loss is ₹20,000, which is 25% of ₹80,000. Recovering it needs ₹20,000 ÷ ₹60,000, about a 33% gain, because the gain is calculated on the smaller amount.

Q: Your capital is ₹75,000 and you risk 1% per trade. The planned entry is ₹318 and the stop-loss is ₹303. How many shares should you buy?
A: 235
A: 75
A: 25
A*: 50
E: The risk amount is 1% of ₹75,000 = ₹750 and the risk per share is ₹318 − ₹303 = ₹15, so 750 ÷ 15 = 50 shares. The position value, 50 × ₹318 = ₹15,900, fits within the capital.

Q: You plan to buy Stock A at ₹630. Support is a zone from ₹602 to ₹608, and the ATR is about ₹10. Which stop-loss best follows the approach in this module?
A: ₹617.40, a fixed 2% below the entry.
A: ₹605, in the middle of the support zone.
A*: ₹596, below the zone and the round number ₹600, with room for normal volatility.
A: ₹560, as far away as possible so it is never hit.
E: A structure-based stop goes just beyond the level that proves the idea wrong, with a buffer for volatility. ₹596 clears both the support zone and the obvious round number of ₹600.

Q: Your plan uses a reward-to-risk of 1:2. Before costs, what win rate do you need just to break even?
A*: About 33%
A: 50%
A: About 67%
A: 20%
E: Breakeven win rate = Risk ÷ (Risk + Reward) = 1 ÷ (1 + 2), about 33%. Charges push the real figure a little higher.

Q: Over 10 trades you have 3 winners of +2R each and 7 losers of −1R each. What is the expectancy per trade?
A: +0.1R
A*: −0.1R
A: +0.6R
A: −0.4R
E: Expectancy = (0.3 × 2) − (0.7 × 1) = 0.6 − 0.7 = −0.1R. A 30% win rate is below the roughly 33% needed to break even at 1:2.
