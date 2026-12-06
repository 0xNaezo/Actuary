"""Shared helpers for the keyed (Startup) backfill."""

from __future__ import annotations

import asyncio
import logging
from datetime import date, timedelta
from typing import Any, Awaitable, Callable, Iterable

from ..config import FREEZE_DATE, HISTORY_START

log = logging.getLogger("actuary.ingest")


def weekly_dates(start: date = HISTORY_START, end: date = FREEZE_DATE) -> list[date]:
    """Every Sunday from the first CMC snapshot (2013-04-28 was a Sunday) to the day before freeze."""
    last = end - timedelta(days=1)
    d = start + timedelta(days=(6 - start.weekday()) % 7)
    out = []
    while d <= last:
        out.append(d)
        d += timedelta(days=7)
    return out


def monthly_dates(start: date = HISTORY_START, end: date = FREEZE_DATE) -> list[date]:
    out = []
    y, m = start.year, start.month
    if start.day != 1:
        m += 1
        if m == 13:
            y, m = y + 1, 1
    while date(y, m, 1) < end:
        out.append(date(y, m, 1))
        m += 1
        if m == 13:
            y, m = y + 1, 1
    return out


def chunks(seq: list[Any], n: int) -> Iterable[list[Any]]:
    for i in range(0, len(seq), n):
        yield seq[i : i + n]


async def gather_progress(label: str, factories: list[Callable[[], Awaitable[Any]]], every: int = 25) -> list[Any]:
    """Run coroutine factories concurrently (the client semaphore bounds concurrency)."""
    done = 0
    results: list[Any] = [None] * len(factories)

    async def run(i: int, f: Callable[[], Awaitable[Any]]) -> None:
        nonlocal done
        results[i] = await f()
        done += 1
        if done % every == 0 or done == len(factories):
            log.info("%s: %d/%d", label, done, len(factories))

    await asyncio.gather(*(run(i, f) for i, f in enumerate(factories)))
    return results
