"""Works out the market box on the home page from two official sources, and writes it as one small JSON file.

Run: python market_box.py <file to write>

Sources (both may be shown publicly, checked 25 December 2026):
- European Central Bank euro reference rates: free to reuse if the ECB is named as the source and calculated figures are described as such.
- US Treasury daily par yield curve: US government data.

It never guesses. If a source is missing, late or looks wrong, it stops with an error and leaves the old file alone. The page shows the
data's own date and hides the box once that date is too old, so a missed update can never look like today's market.
It says what moved and by how much. It never says why, because these figures don't show that.
"""
import csv
import io
import json
import sys
import time
import urllib.error
import urllib.request
import zipfile
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from statistics import median

ECB = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.zip"
TREASURY = ("https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/{year}/all"
            "?type=daily_treasury_yield_curve&field_tdr_date_value={year}&page&_format=csv")
# Left out on purpose: the Hong Kong dollar (tied to the US dollar) and the Danish krone (tied to the euro, so it only repeats it).
NAMES = {
    "EUR": "euro", "GBP": "British pound", "JPY": "Japanese yen", "CHF": "Swiss franc", "SEK": "Swedish krona", "NOK": "Norwegian krone",
    "ISK": "Icelandic króna", "PLN": "Polish złoty", "CZK": "Czech koruna", "HUF": "Hungarian forint", "RON": "Romanian leu",
    "TRY": "Turkish lira", "AUD": "Australian dollar", "NZD": "New Zealand dollar", "CAD": "Canadian dollar", "MXN": "Mexican peso",
    "BRL": "Brazilian real", "CNY": "Chinese yuan", "KRW": "South Korean won", "INR": "Indian rupee", "IDR": "Indonesian rupiah",
    "MYR": "Malaysian ringgit", "PHP": "Philippine peso", "SGD": "Singapore dollar", "THB": "Thai baht", "ILS": "Israeli shekel",
    "ZAR": "South African rand",
}
YIELD = "US10Y"
WEEKS = 52        # how many earlier weeks a move is compared with
MAX_AGE = 5       # days: the longest normal gap is Easter, Thursday to Tuesday
MAX_DAY = 25.0    # %: a bigger one-day currency move is treated as a data error
Series = dict[date, float]


class BadData(Exception):
    """The data can't be trusted, so nothing is written."""


def number(text: str | None) -> float | None:
    """A number, or None when the source has none. Missing stays missing; it is never turned into zero."""
    text = (text or "").strip()
    return None if text in ("", "N/A") else float(text)


def read_ecb(text: str) -> dict[str, Series]:
    """Dollars per unit of each currency.

    The ECB gives units per euro. If one euro is U dollars and one euro is C units of a currency, one unit is worth U / C dollars.
    The euro itself is worth U dollars.
    """
    out: dict[str, Series] = {code: {} for code in NAMES}
    for row in csv.DictReader(io.StringIO(text)):
        row = {(key or "").strip(): value for key, value in row.items()}
        day, usd = date.fromisoformat(row["Date"].strip()), number(row.get("USD"))
        if usd is None:
            continue
        for code in NAMES:
            per_euro = 1.0 if code == "EUR" else number(row.get(code))
            if per_euro is not None:
                if per_euro <= 0 or usd <= 0:
                    raise BadData(f"{code} on {day} is not a positive rate")
                out[code][day] = usd / per_euro
    return out


def read_treasury(text: str) -> Series:
    """The 10-year yield, in %."""
    out: Series = {}
    for row in csv.DictReader(io.StringIO(text)):
        value = number(row.get("10 Yr"))
        if value is not None:
            out[datetime.strptime(row["Date"].strip(), "%m/%d/%Y").date()] = value
    return out


def change(code: str, old: float, new: float) -> float:
    """Percent for a currency, percentage points for the yield (4.80% to 4.93% is 0.13 points)."""
    return new - old if code == YIELD else (new / old - 1) * 100


def friday(day: date) -> date:
    """The Friday of that Monday-to-Sunday week."""
    return day + timedelta(days=4 - day.weekday())


def week_ends(series: Series) -> dict[date, date]:
    """For each week, named by its Friday, the last day that has a figure."""
    out: dict[date, date] = {}
    for day in sorted(series):
        out[friday(day)] = day
    return out


def week_moves(code: str, series: Series, week: date) -> tuple[list[float], date, date] | None:
    """The moves for the WEEKS weeks before `week` and then for `week` itself, oldest first, with the two days the last one runs between.

    None if any week is missing or `week` stops before Wednesday: a move over a gap is not a one-week move.
    """
    ends = week_ends(series)
    fridays = [week - timedelta(weeks=n) for n in range(WEEKS + 1, -1, -1)]
    if any(f not in ends for f in fridays) or ends[week] < week - timedelta(days=2):
        return None
    days = [ends[f] for f in fridays]
    return [change(code, series[a], series[b]) for a, b in zip(days, days[1:])], days[-2], days[-1]


def most_unusual(data: dict[str, Series], today: date) -> dict:
    """The move in the last finished week that was biggest compared with that market's own typical week.

    Typical = the median size (ignoring direction) of its moves in the 52 weeks before. Example: a currency that usually moves 0.5% a week
    and moved 2% scores 4, and beats one that usually moves 2% and moved 3% (score 1.5).
    """
    week = friday(today) if today.weekday() >= 5 else friday(today) - timedelta(weeks=1)
    found = []
    for code, series in data.items():
        result = week_moves(code, series, week)
        if result:
            moves, start, end = result
            typical = median(abs(m) for m in moves[:-1])
            if typical > 0:
                found.append((abs(moves[-1]) / typical, code, moves, typical, start, end))
    if len(found) < 20:
        raise BadData(f"only {len(found)} markets have every week needed for the week to {week}")
    ratio, code, moves, typical, start, end = max(found)
    return {"code": code, "name": NAMES.get(code, "US 10-year government bond yield"), "from": start.isoformat(), "to": end.isoformat(),
            "move": round(moves[-1], 2), "typical": round(typical, 2), "ratio": round(ratio, 1), "level": round(data[code][end], 2) if code == YIELD else None,
            "compared": len(found), "sizes": [round(abs(m), 2) for m in moves]}


def months_ago(name: str, series: Series, day: date) -> date:
    """The day three months (91 days) before `day`, or the last day with a figure in the week before that."""
    then = day - timedelta(days=91)
    days = [d for d in series if then - timedelta(days=7) <= d <= then]
    if not days:
        raise BadData(f"{name}: no figure from three months before {day}")
    return max(days)


def trends(rates: dict[str, Series], ten_year: Series, day: date, y_day: date) -> dict:
    """The last three months: the pound, the dollar against all the others, and the 10-year yield.

    The dollar has risen against a currency when that currency is now worth fewer dollars.
    `place` is where the yield sits in its range for the past year: 0 is the lowest, 1 the highest.
    """
    start, y_start = months_ago("ECB", rates["GBP"], day), months_ago("Treasury", ten_year, y_day)
    both = [s for s in rates.values() if start in s and day in s]
    if len(both) < 20:
        raise BadData(f"only {len(both)} currencies have a figure for {start}")
    year = [v for d, v in ten_year.items() if y_day - timedelta(days=365) <= d <= y_day]
    low, high = min(year), max(year)
    return {"from": start.isoformat(), "pound": round(change("GBP", rates["GBP"][start], rates["GBP"][day]), 1),
            "dollar": {"up": sum(s[day] < s[start] for s in both), "of": len(both)},
            "us10y": {"change": round(ten_year[y_day] - ten_year[y_start], 2), "place": round((ten_year[y_day] - low) / (high - low), 2) if high > low else None}}


def last_two(name: str, series: Series, today: date) -> tuple[date, date]:
    """The last two days with a figure, after checking that they are recent."""
    days = sorted(series)
    if len(days) < 2:
        raise BadData(f"{name}: no figures")
    if days[-1] > today:
        raise BadData(f"{name}: dated in the future, {days[-1]}")
    if (today - days[-1]).days > MAX_AGE:
        raise BadData(f"{name}: last figure is from {days[-1]}")
    if (days[-1] - days[-2]).days > MAX_AGE + 1:
        raise BadData(f"{name}: gap between {days[-2]} and {days[-1]}")
    return days[-2], days[-1]


def build(rates: dict[str, Series], ten_year: Series, today: date) -> dict:
    """Everything the box shows."""
    before, day = last_two("ECB", rates["EUR"], today)
    y_before, y_day = last_two("Treasury", ten_year, today)
    if not all(-2 < ten_year[d] < 25 for d in (y_before, y_day)) or abs(ten_year[y_day] - ten_year[y_before]) > 1.5:
        raise BadData("Treasury: the 10-year yield looks wrong")
    moves = {code: change(code, s[before], s[day]) for code, s in rates.items() if before in s and day in s}
    if len(moves) < 20 or "GBP" not in moves:
        raise BadData(f"ECB: only {len(moves)} currencies on {day}")
    for code, move in moves.items():
        if abs(move) > MAX_DAY:
            raise BadData(f"ECB: {code} moved {move:.1f}% in a day")
    pound = {d: rates["GBP"][d] / rates["EUR"][d] for d in (before, day)}  # euros per pound = (dollars per pound) / (dollars per euro)
    top = max(moves, key=lambda code: abs(moves[code]))
    return {
        "made": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "day": day.isoformat(),
        "pound_usd": {"value": round(rates["GBP"][day], 4), "change": round(moves["GBP"], 2)},
        "pound_eur": {"value": round(pound[day], 4), "change": round(change("GBP", pound[before], pound[day]), 2)},
        "us10y": {"value": round(ten_year[y_day], 2), "change": round(ten_year[y_day] - ten_year[y_before], 2), "day": y_day.isoformat()},
        "mover": {"name": NAMES[top], "change": round(moves[top], 2), "compared": len(moves)},
        "trends": trends(rates, ten_year, day, y_day),
        "week": most_unusual({**rates, YIELD: ten_year}, today),
    }


def download(url: str) -> bytes:
    """Three tries, because a busy server is not a reason to miss a day."""
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (market box)"}), timeout=60) as reply:
                return reply.read()
        except OSError as error:
            if attempt == 2 or getattr(error, "code", None) == 404:  # a page that isn't there won't appear in 20 seconds
                raise
            time.sleep(20)
    raise AssertionError


def ten_year_yields(today: date) -> Series:
    """The 10-year yield for this year and the two before, one file a year.

    The Treasury has no file for a new year until its first trading day is over (found on 1 January 2027), so in January a missing file
    for the new year is normal. Any other missing file is an error. `build` still refuses if the last figure is too old.
    """
    out: Series = {}
    for year in (today.year - 2, today.year - 1, today.year):
        try:
            out |= read_treasury(download(TREASURY.format(year=year)).decode("utf-8-sig"))
        except urllib.error.HTTPError as error:
            if not (error.code == 404 and year == today.year and today.month == 1):
                raise
    return out


def main(out: Path) -> None:
    today = datetime.now(timezone.utc).date()
    with zipfile.ZipFile(io.BytesIO(download(ECB))) as z:
        rates = read_ecb(z.read(z.namelist()[0]).decode("utf-8-sig"))
    box = build(rates, ten_year_yields(today), today)
    out.write_text(json.dumps(box, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
