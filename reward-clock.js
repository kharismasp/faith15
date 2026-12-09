'use strict';

(function (root) {
  const minute = 60_000;

  function fresh() {
    return { claimedApples: 0, grantedMinutes: 0, bankMs: 0, endsAt: 0, drawingChoice: '', strokes: [] };
  }

  function tiers(total) {
    return [
      { apples: Math.ceil(total / 2), minutes: 2, fraction: 'half' },
      { apples: Math.ceil(total * 2 / 3), minutes: 4, fraction: 'two-thirds' },
      { apples: total, minutes: 8, fraction: 'all' },
    ];
  }

  function remaining(reward, now = Date.now()) {
    return Math.max(0, reward.endsAt - now);
  }

  function exchange(reward, earned, total, targetMinutes, now = Date.now()) {
    const tier = tiers(total).find(item => item.minutes === targetMinutes);
    if (!tier || earned < tier.apples || reward.grantedMinutes >= tier.minutes) return false;
    const extraMs = (tier.minutes - reward.grantedMinutes) * minute;
    reward.claimedApples = tier.apples;
    reward.grantedMinutes = tier.minutes;
    if (remaining(reward, now)) reward.endsAt += extraMs;
    else reward.bankMs += extraMs;
    return true;
  }

  function start(reward, now = Date.now()) {
    if (remaining(reward, now)) return true;
    if (reward.bankMs <= 0) return false;
    reward.endsAt = now + reward.bankMs;
    reward.bankMs = 0;
    return true;
  }

  function format(ms) {
    const seconds = Math.ceil(Math.max(0, ms) / 1000);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  root.GardenRewardClock = { fresh, tiers, remaining, exchange, start, format };
})(typeof window === 'undefined' ? globalThis : window);
