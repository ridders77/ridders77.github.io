"""Run: python -m pytest .github"""
from datetime import date, timedelta
from urllib.error import HTTPError

import pytest

import market_box as m

TODAY = date(2026, 12, 19)  # a Saturday, so the week to Friday 18 December is finished


def weekdays(n=420, end=date(2026, 12, 18)):
    return sorted(d for d in (end - timedelta(days=i) for i in range(n)) if d.weekday() < 5)


def flat():
    """Every market goes up 1% and back down again on alternate weeks, so a typical week is about 1%."""
    level = lambda d: 1.01 if (m.friday(d).toordinal() // 7) % 2 else 1.0
    return {c: {d: level(d) for d in weekdays()} for c in m.NAMES}, {d: 4 + level(d) for d in weekdays()}


def test_ecb_rates_become_dollars_per_unit():
    r = m.read_ecb("Date,USD,JPY,GBP,RUB,\n2026-12-18,1.20,180,0.80,N/A,\n")
    d = date(2026, 12, 18)
    assert r["EUR"][d] == 1.2 and r["GBP"][d] == pytest.approx(1.5) and r["JPY"][d] == pytest.approx(1.2 / 180)
    assert d not in r["PLN"]  # missing stays missing


def test_treasury():
    assert m.read_treasury('Date,"1 Mo","10 Yr"\n12/18/2026,4.1,4.88\n12/17/2026,4.1,\n') == {date(2026, 12, 18): 4.88}


def test_changes_by_hand():
    assert m.change("GBP", 1.25, 1.30) == pytest.approx(4.0)
    assert m.change(m.YIELD, 4.80, 4.93) == pytest.approx(0.13)


def test_daily_figures_by_hand():
    rates, y = flat()
    a, b = date(2026, 12, 17), date(2026, 12, 18)
    rates["EUR"] |= {a: 1.20, b: 1.20}
    rates["GBP"] |= {a: 1.50, b: 1.53}
    rates["BRL"][b] = rates["BRL"][a] * 0.95
    box = m.build(rates, y, TODAY)
    assert box["day"] == "2026-12-18"
    assert box["pound_usd"] == {"value": 1.53, "change": 2.0} and box["pound_eur"] == {"value": 1.275, "change": 2.0}
    assert box["mover"]["name"] == "Brazilian real" and box["mover"]["change"] == -5.0


def test_most_unusual_compares_with_its_own_typical_week():
    rates, y = flat()
    last = [d for d in weekdays() if d >= date(2026, 12, 14)]
    for d in last:
        rates["TRY"][d] = rates["TRY"][date(2026, 12, 11)] * 1.03
        rates["CHF"][d] = rates["CHF"][date(2026, 12, 11)] * 1.02
    for i, d in enumerate(weekdays()):  # the lira usually moves far more, so its 3% is ordinary
        if d < last[0]:
            rates["TRY"][d] = 1.05 if (m.friday(d).toordinal() // 7) % 2 else 1.0
    for d in last:
        rates["TRY"][d] = rates["TRY"][date(2026, 12, 11)] * 1.03
    w = m.most_unusual({**rates, m.YIELD: y}, TODAY)
    assert w["name"] == "Swiss franc" and w["move"] == 2.0 and w["ratio"] == pytest.approx(2.0, abs=.05)
    assert (w["from"], w["to"], len(w["sizes"])) == ("2026-12-11", "2026-12-18", 53)


def test_the_week_only_changes_when_it_is_over():
    rates, y = flat()
    data = {**rates, m.YIELD: y}
    assert m.most_unusual(data, date(2026, 12, 18))["to"] == "2026-12-11"  # Friday itself: still running
    assert m.most_unusual(data, date(2026, 12, 20))["to"] == "2026-12-18"
    assert m.most_unusual(data, date(2026, 12, 21))["to"] == "2026-12-18"


def test_a_short_holiday_week_counts_but_half_a_week_does_not():
    s = {d: 1 + i / 1000 for i, d in enumerate(weekdays())}
    week = date(2026, 12, 18)
    for gone, ok in [([18], True), ([17, 18], True), ([16, 17, 18], False)]:
        cut = {d: v for d, v in s.items() if d not in [date(2026, 12, g) for g in gone]}
        assert (m.week_moves("GBP", cut, week) is not None) == ok
    assert m.week_moves("GBP", {d: v for d, v in s.items() if m.friday(d) != date(2026, 6, 5)}, week) is None


@pytest.mark.parametrize("spoil", ["old", "future", "jump", "few", "yield", "no yield", "gap"])
def test_bad_data_is_refused(spoil):
    rates, y = flat()
    today, last = TODAY, date(2026, 12, 18)
    if spoil == "old": today = date(2026, 12, 28)
    if spoil == "future": today = date(2026, 12, 17)
    if spoil == "jump": rates["GBP"][last] *= 10
    if spoil == "few": rates = {c: s if c in ("EUR", "GBP") else {} for c, s in rates.items()}
    if spoil == "yield": y[last] = 49.3
    if spoil == "no yield": y = {}
    if spoil == "gap": rates["EUR"] = {d: v for d, v in rates["EUR"].items() if not date(2026, 12, 8) <= d <= date(2026, 12, 17)}
    with pytest.raises(m.BadData):
        m.build(rates, y, today)


def test_a_failed_run_leaves_the_old_file_alone(tmp_path, monkeypatch):
    out = tmp_path / "latest.json"
    out.write_text("old")
    def fail(url): raise OSError("down")
    monkeypatch.setattr(m, "download", fail)
    with pytest.raises(OSError):
        m.main(out)
    assert out.read_text() == "old"


def test_trends_by_hand():
    rates, y = flat()
    day, start = date(2026, 12, 18), date(2026, 9, 18)  # 91 days apart
    for code, s in rates.items():
        s[start], s[day] = 1.0, 0.9 if code in ("JPY", "TRY") else 1.1
    rates["GBP"] |= {start: 1.25, day: 1.30}
    y |= {start: 4.60, day: 4.85, date(2026, 3, 2): 4.05, date(2026, 6, 1): 5.05, date(2025, 11, 3): 9.0}  # the 9 is over a year old
    y = {d: v for d, v in y.items() if d in (start, day, date(2026, 3, 2), date(2026, 6, 1), date(2025, 11, 3))}
    t = m.trends(rates, y, day, day)
    assert t == {"from": "2026-09-18", "pound": 4.0, "dollar": {"up": 2, "of": 27}, "us10y": {"change": 0.25, "place": 0.8}}


def test_trend_start_falls_back_over_a_holiday_but_not_over_a_hole():
    s = {d: 1.0 for d in weekdays()}
    del s[date(2026, 9, 18)]
    assert m.months_ago("x", s, date(2026, 12, 18)) == date(2026, 9, 17)
    with pytest.raises(m.BadData):
        m.months_ago("x", {d: v for d, v in s.items() if not date(2026, 9, 1) <= d <= date(2026, 9, 30)}, date(2026, 12, 18))


def treasury_with_missing(missing, code=404):
    def download(url):
        year = int(url.split("/all")[0][-4:])
        if year == missing:
            raise HTTPError(url, code, "x", {}, None)
        return f'Date,"10 Yr"\n12/30/{year},5.06\n'.encode()
    return download


def test_no_treasury_file_yet_in_january_is_normal(monkeypatch):
    monkeypatch.setattr(m, "download", treasury_with_missing(2027))
    assert max(m.ten_year_yields(date(2027, 1, 1))) == date(2026, 12, 30)


@pytest.mark.parametrize("missing, code, today", [
    (2027, 404, date(2027, 2, 1)),   # by February the file must be there
    (2026, 404, date(2027, 1, 1)),   # last year's file must always be there
    (2027, 500, date(2027, 1, 1)),   # the server is broken, which is not the same as no file yet
])
def test_other_missing_treasury_files_are_errors(monkeypatch, missing, code, today):
    monkeypatch.setattr(m, "download", treasury_with_missing(missing, code))
    with pytest.raises(HTTPError):
        m.ten_year_yields(today)


def test_a_missing_new_year_file_cannot_hide_old_figures():
    rates, y = flat()
    with pytest.raises(m.BadData):  # currencies up to date, yield stuck a week back
        m.build(rates, {d: v for d, v in y.items() if d <= date(2026, 12, 11)}, TODAY)
