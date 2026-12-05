---
date: 2026-12-05
title: "Does an AI trading agent beat a 50-year-old rule? How I built a fair test with Claude"
description: "I designed a forward-test harness that pits a multi-agent LLM trading framework against a simple moving-average baseline, with paper money and hard-coded risk rules."
tags: [AI, Claude, LLM agents, Python]
---


Every few weeks someone posts a screenshot of an AI agent "beating the market." I wanted to know if it was true, and I wanted an answer I could actually trust. So I built **Tradebot**: not a bot that trades for me, but a harness that tests whether an LLM trading agent adds anything over boring baselines.

This post is about how I designed it with Claude as my pair engineer, and the decisions that made the test fair. It's a research project with paper money only. Nothing here is financial advice.


![Tradebot architecture: a daily scheduled run asks TradingAgents and an SMA baseline for decisions, logs them append-only, scores them later, and only sends paper orders through a deterministic risk guard]({{ '/assets/img/posts/tradebot-architecture.svg' | relative_url }})
*How Tradebot fits together. The LLM only ever produces a signal; everything that touches money is plain code.*

## The question

[TradingAgents](https://github.com/TauricResearch/TradingAgents) is an open-source multi-agent framework. Separate LLM "analysts" read news, fundamentals, social sentiment and technicals, debate each other, and produce a BUY, HOLD or SELL call. It's an impressive demo. The real question is simpler:

**Does it beat a 50/200-day moving-average crossover, and does it beat just holding everything?**

If it can't beat those, the extra complexity (and compute) isn't buying anything.

## Design decision 1: forward test, not backtest

My first instinct as an engineer was a backtest: replay five years of history and score the agent. Working through it with Claude, we hit the problem fast. **LLMs have read history.** A model trained on the internet "knows" NVIDIA went up. A backtest of an LLM leaks the future into its decisions, so it looks smarter than it is.

So Tradebot only runs forward:

- Every weekday after the close, it asks each source for a decision on each ticker.
- The decision goes into an **append-only log** (SQLite). Once a decision exists for a (date, ticker, source), it's never overwritten.
- Only after 1, 5 and 20 trading days have actually passed does `score.py` compute the return, measured from the **next day's close**, so running late in the evening can't sneak in information.

This is slower (you have to wait for the future to happen), but it's the only version of the test I'd believe.

## Design decision 2: the LLM proposes, code disposes

The second rule came straight from my day job in SRE: **never let the non-deterministic component hold the safety controls.**

The LLM decides *whether* to buy. Plain, tested Python decides everything else:

```python
"""Deterministic risk rules. The LLM never overrides anything in this file."""

def position_size(equity, price, cfg):
    """Shares such that hitting the stop loses <= max_risk_per_trade_pct of equity,
    and the position never exceeds max_position_pct of equity."""
```

The risk module sizes every position so a stopped-out trade loses at most 1% of the account, caps any one position at 10%, limits open positions, stops new entries after a 2% daily drawdown, skips blackout dates like earnings, and halts everything if a file called `KILL` exists. That's the same idea as a feature flag or circuit breaker at work: the off switch should be simpler than the thing it switches off.

Orders, when enabled, go to Alpaca's **paper** account as bracket orders, with the stop and target held server-side so protection survives even if my laptop crashes. There is no live-trading switch: the broker client is hard-coded to paper.

## Design decision 3: a baseline that's hard to embarrass

A test needs something to lose to. Tradebot scores every source the same way:

- **TradingAgents:** the multi-agent LLM
- **SMA 50/200:** buy when the 50-day average is above the 200-day
- **Hold everything:** the average return across all decisions
- **SPY:** the market over the same window

The number that matters is `edge_vs_all`: the average return of BUY calls minus the "just hold" average, after an assumed 10 bps of round-trip cost. And `score.py` warns until each source has at least **30 BUY decisions**, because five lucky calls prove nothing.

## Design decision 4: run it for free, on a laptop

LLM calls add up fast when four analysts debate five tickers every day. I point TradingAgents at a **local model** (Qwen3 8B via Ollama) so the daily run costs nothing. Two lessons from making that work:

- **Context length matters.** Ollama defaults to a 4k context, which silently truncates TradingAgents' long prompts. A 16k custom model fixed it.
- **Tune for the hardware.** Turning off the model's hidden "thinking," capping tool rounds and news articles brought a run down to about 45-75 minutes per ticker on an M1 with 16 GB.

The trade-off is honest: a small local model reasons worse than a hosted one, so a loss to the baseline might say more about the model than the framework. Switching to Claude is a two-line config change when I want to test that.

## The boring parts that make it real

The difference between a weekend demo and something you can leave running is all operations:

- `launchd` runs it every weekday at 6 PM, wrapped in `caffeinate` so the Mac stays awake.
- A file lock means two runs never overlap.
- API keys live in the macOS Keychain, not in a file.
- A local dashboard shows live signals, progress toward 30 BUYs, the scorecard vs SPY, price charts with every decision marked, and the analyst reports behind each LLM call.
- Offline tests cover the risk rules and scoring.

![Tradebot dashboard showing run buttons, decision counts, progress toward 30 BUYs per source, and the latest signals from both sources side by side]({{ '/assets/img/posts/tradebot-dashboard-overview.png' | relative_url }})
*The local dashboard after the first two trading days: 20 decisions logged, and a long way to go before 30 BUYs per source.*


![Tradebot decision history: each ticker gets a decision from the SMA baseline in seconds and from TradingAgents in about 45-75 minutes, with the analyst reports one click away]({{ '/assets/img/posts/tradebot-dashboard-history.png' | relative_url }})
*Every decision is logged with how long it took and why. The LLM calls take close to an hour each on a laptop; the baseline takes two seconds.*

## Where it stands

The protocol is deliberately patient:

1. **Weeks 1-8:** log decisions only, no orders.
2. **Don't judge** until each source has 30+ BUYs and has lived through at least one down-market stretch.
3. Only if TradingAgents beats both the SMA baseline *and* "hold everything" after costs, switch on paper trading for another 2-3 months.
4. Real money, if ever, is a separate and deliberate decision.

I'll post the scorecard when there's enough data to mean something, whichever way it goes.

## Build your own

If you want to run a test like this, the pattern generalizes well beyond trading:

1. **Write down the question as a comparison** against something simple.
2. **Log before you score**, and never let the scorer see the future.
3. **Keep safety rules in deterministic code**, outside the model's control.
4. **Decide your sample size up front**, so you don't stop when the numbers look good.

