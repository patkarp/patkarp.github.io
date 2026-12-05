---
date: 2026-12-05
title: "Treating my house like production: a Home Assistant wall panel, built with Claude"
description: "How I turned two old iPads into a smart-home control panel, kept the whole setup in Git with CI and automatic updates, and what I'd tell you before you build your own."
tags: [Home Assistant, Claude, GitOps, Smart home]
---


Most smart homes end up as a drawer full of apps: one for the thermostat, one for the cameras, one for the lights, one for the vacuum. I wanted one screen on the wall that runs the whole house, and I wanted to run it the way I run infrastructure at work: in Git, checked before it ships, and updated without me babysitting it.

This is how I built it with Claude, and a short guide at the end if you want to design your own.

<figure class="wide"><img src="{{ '/assets/img/posts/home-dashboard-living-1.jpg' | relative_url }}" alt="Home Dashboard living-room home screen on an iPad: status chips, quick controls, climate, a dimmer and camera tiles"><figcaption>The living-room iPad's home screen. Shown with sample data.</figcaption></figure>


## Architecture

Three layers do all the work: the devices, Home Assistant in the middle, and the wall panels on top. Underneath sits the GitOps loop that keeps the whole thing versioned, checked and up to date.

<figure class="diagram"><img src="{{ '/assets/img/posts/home-dashboard-architecture.svg' | relative_url }}" alt="Home Dashboard architecture: devices connect to Home Assistant, which serves two iPad wall panels over its WebSocket API; the config lives in GitHub with CI checks, Renovate update PRs and daily backups to the NAS"><figcaption>How it all fits together. The repo is Home Assistant's config folder, so a merge plus a git pull is a deploy.</figcaption></figure>

### The pieces

- **Home Assistant** is the hub. It talks to the thermostat, lights, locks, TVs, speakers, robot vacuums and cameras, and exposes all of them through one API.
- **Two old iPads** are the wall panels. They're old enough that modern dashboards won't run on their version of Safari, which turned out to shape the whole design.
- **A Git repo** holds the entire configuration. The repo *is* Home Assistant's `/config` folder, so the same checkout runs on a Mac, under Docker, or on the NAS.

## Design decision 1: write the panel for the hardware you have



Home Assistant has a great built-in dashboard, but it needs a modern browser. Rather than buy new tablets, I had Claude help me write a small custom panel in **plain ES5 JavaScript**, which still runs on an iPad mini 2.

It talks to Home Assistant's WebSocket API directly and gives each iPad its own layout from one config file:

- a **living-room profile** with favorites, climate, dimmers, TV, music, calendar and cleaning tiles
- a **security profile** with cameras front and center and no screensaver
- live camera streams, the weather in the top bar, and the week's calendar
- a photo screensaver after two minutes without a touch

<div class="gallery">
  <figure><a href="{{ '/assets/img/posts/home-dashboard-living-2-tv.jpg' | relative_url }}"><img src="{{ '/assets/img/posts/home-dashboard-living-2-tv.jpg' | relative_url }}" alt="Living room view with a dimmer, two camera tiles and a TV remote" loading="lazy"></a><figcaption>Living room: dimmer, cameras and the TV remote</figcaption></figure>
  <figure><a href="{{ '/assets/img/posts/home-dashboard-living-3-music.jpg' | relative_url }}"><img src="{{ '/assets/img/posts/home-dashboard-living-3-music.jpg' | relative_url }}" alt="Music picker showing playlists playing on the living room TV" loading="lazy"></a><figcaption>Music: playlists, one tap to play</figcaption></figure>
  <figure><a href="{{ '/assets/img/posts/home-dashboard-security-1.jpg' | relative_url }}"><img src="{{ '/assets/img/posts/home-dashboard-security-1.jpg' | relative_url }}" alt="Security iPad profile with live cameras, lock, alarm and a doors and windows list" loading="lazy"></a><figcaption>The security iPad: live cameras, lock, alarm, doors and windows</figcaption></figure>
  <figure><a href="{{ '/assets/img/posts/home-dashboard-camera-controls.jpg' | relative_url }}"><img src="{{ '/assets/img/posts/home-dashboard-camera-controls.jpg' | relative_url }}" alt="Full-screen camera view with a two-tap unlock button and light toggles" loading="lazy"></a><figcaption>Camera view: unlock takes two taps, on purpose</figcaption></figure>
</div>

<div class="gallery">
  <figure><a href="{{ '/assets/img/posts/home-dashboard-saver-v3.jpg' | relative_url }}"><img src="{{ '/assets/img/posts/home-dashboard-saver-v3.jpg' | relative_url }}" alt="Landscape screensaver with a large clock, today's calendar, a five-day forecast and the song now playing" loading="lazy"></a><figcaption>Screensaver: clock, calendar, forecast, now playing</figcaption></figure>
  <figure><a href="{{ '/assets/img/posts/home-dashboard-saver-portrait-v3.jpg' | relative_url }}"><img src="{{ '/assets/img/posts/home-dashboard-saver-portrait-v3.jpg' | relative_url }}" alt="Portrait version of the screensaver" loading="lazy"></a><figcaption>The same screensaver in portrait</figcaption></figure>
</div>
<p class="muted" style="text-align:center">All screenshots use sample data.</p>

One small decision I like: some things are deliberately **never** a tile. Sirens and camera settings shouldn't be one accidental tap away on a wall in a hallway.

## Design decision 2: the house lives in Git

Every automation, script, scene and panel change is a commit. That gives me the things I take for granted at work:

- **History.** When something breaks, `git log` tells me what changed.
- **Review.** Changes go through pull requests, even when I'm the only reviewer.
- **Portability.** Moving to new hardware is a clone and a restore, not a weekend of clicking.

Secrets never go in the repo. Tokens live in `secrets.yaml` (ignored by Git), and the panel's access token stays in each iPad's browser storage. A `secrets.example.yaml` with fake values is committed so the config can still be checked.

Git also has a clear boundary: device logins, the database and the screensaver photos come back from a Home Assistant **backup**, not from Git. Knowing which is which is half of a good recovery plan.

## Design decision 3: CI for a house

Every push and pull request runs two checks in GitHub Actions:

1. **Home Assistant's own config check**, run against the example secrets, so a typo in YAML never reaches the real house.
2. **A Docker Compose validation** for the fallback setup that runs Home Assistant, an MQTT broker and the camera bridge in containers.

It's the cheapest insurance I've ever set up. A broken config used to mean a house where the lights don't respond. Now it means a red X on a pull request.

## Design decision 4: updates that don't need me

[Renovate](https://docs.renovatebot.com/) opens update pull requests every Saturday morning, with rules that match how much I trust each piece:

- **Small updates** to the MQTT broker, the camera bridge and the CI actions **merge themselves** once checks pass.
- **Home Assistant releases always wait for me**, grouped into one PR per monthly release, because those are the ones that occasionally change behavior.

Home Assistant itself, its add-ons and integrations update from its own Settings screen. The table in the README says which tool owns which update, so nothing falls through the cracks.

## What's next: moving it to a NAS

Home Assistant currently runs in a VM on a Mac. Next it moves to a virtual machine on a UGREEN NAS, restored from a full backup, so the house no longer depends on my laptop being awake. That build is the next series on this blog.

## Design your own: a starter guide

If you want a panel like this, here's the order I'd do it in:

1. **List the five things you touch every day.** Thermostat, lights, a lock, the TV, music. That's your first screen. Everything else can wait.
2. **Pick the hub first, the screen second.** Get every device into Home Assistant and working from its normal dashboard before you design anything custom.
3. **Put `/config` in Git on day one.** Add `secrets.yaml` to `.gitignore` and commit a `secrets.example.yaml` with fake values.
4. **Add a config check in CI** before you have anything worth breaking.
5. **Decide what should never be one tap away.** Alarms, camera settings, anything that unlocks a door.
6. **Design for the screen you already own.** Old tablets are perfect wall panels if you keep the code simple.
7. **Automate updates, but not all of them.** Let small updates merge themselves and hold the big ones for a human.
8. **Know what Git doesn't cover**, and turn on automatic backups for the rest.

If you'd like help designing one, [message me on LinkedIn](https://www.linkedin.com/in/prathameshpatkar/).
