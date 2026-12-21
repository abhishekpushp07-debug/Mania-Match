"""Expand printed Bollywood film credits, dialogue, and character records."""

import re
from collections import defaultdict
from dataclasses import dataclass


FILM_RECORD = re.compile(
    r"(?P<title>[^\[\]]+?) \((?P<year>\d{4})\)(?P<early_level>\*)?: "
    r"(?P<cast>[^\[\]]+?)\. Dir (?P<director>(?:(?!\. (?:Music |Songs: ))[^\[\]])+?)"
    r"(?:\. Music (?P<music>(?:(?!\. Songs: )[^\[\]])+?))?"
    r"(?:\. Songs: (?P<songs>[^\[\]]+\[[^\[\]]+\](?:; [^\[\]]+\[[^\[\]]+\])*))?\.$"
)
DIFFICULTY = {
    "B1": 1.0, "B2": 3.0, "B3": 3.5, "B4": 2.5,
    "B5": 1.5, "B6": 2.5, "B7": 3.5,
    "B8": 2.0, "B9": 2.0, "B10": 2.5, "B11": 3.0,
}


@dataclass(frozen=True)
class Film:
    title: str
    year: str
    cast: tuple
    director: str
    music: str | None
    songs: str | None
    early_level: bool

    def year_title(self):
        return f"{self.title} ({self.year})"

    def card_title(self, remakes):
        if len(remakes) < 2:
            return self.title
        # The decade distinguishes the film without revealing its exact year in B4.
        return f"{self.title} ({self.year[:3]}0s)"


def parse_film(row):
    record = row["printed_record"]
    match = FILM_RECORD.fullmatch(record)
    if match is None:
        raise ValueError(f"Malformed Bollywood film record: {record}")
    return Film(
        match["title"], match["year"], tuple(match["cast"].split(", ")),
        match["director"], match["music"], match["songs"], bool(match["early_level"]),
    )


def film_pairs(film, remakes):
    title = film.card_title(remakes)
    for actor in film.cast:
        yield "B1", title, actor
    yield "B2", title, film.director
    if film.music:
        yield "B3", title, film.music
    yield "B4", title, film.year

    if film.songs:
        for credit in film.songs.split("; "):
            song, singers = credit[:-1].rsplit(" [", 1)
            yield "B5", song, title
            for singer in singers.split(", "):
                yield "B6", song, singer
            if film.music:
                yield "B7", song, film.music


def resolve_film(title, actor, by_title, by_year_title):
    film = by_year_title.get(title.casefold())
    if film:
        remakes = by_title[film.title.casefold()]
        return film.card_title(remakes), film.early_level

    candidates = by_title.get(title.casefold(), {})
    if len(candidates) > 1:
        matching = [film for film in candidates.values() if actor in film.cast]
        if len(matching) != 1:
            raise ValueError(f"Ambiguous Bollywood film {title!r} for {actor!r}")
        film = matching[0]
        return film.card_title(candidates), film.early_level

    film = next(iter(candidates.values()), None)
    return title, bool(film and film.early_level)


def printed_pairs(rows):
    """Supply pairs in printed order, including the original provenance row."""
    film_rows = [(parse_film(row), row) for row in rows if row["section_index"] == "5"]
    by_title = defaultdict(dict)
    by_year_title = {}
    for film, _ in film_rows:
        by_title[film.title.casefold()][film.year] = film
        by_year_title[film.year_title().casefold()] = film
    for title, remakes in by_title.items():
        if len({film.card_title(remakes).casefold() for film in remakes.values()}) != len(remakes):
            raise ValueError(f"Bollywood title has multiple releases in one decade: {title!r}")

    for film, row in film_rows:
        for relation, clue, answer in film_pairs(film, by_title[film.title.casefold()]):
            yield relation, clue, answer, film.early_level, row

    pipe_relations = {"6": ("B8", "B9"), "7": ("B10", "B11")}
    for row in rows:
        if row["section_index"] in pipe_relations:
            film_relation, star_relation = pipe_relations[row["section_index"]]
            clue, title, actor = row["printed_record"].split(" | ")
            title, early_level = resolve_film(title, actor, by_title, by_year_title)
            yield film_relation, clue, title, early_level, row
            yield star_relation, clue, actor, early_level, row


def expand(rows):
    """Return unique B1–B11 matches with estimated difficulty and CSV provenance."""
    seen = set()
    for relation, clue, answer, early_level, row in printed_pairs(rows):
        identity = relation, clue.casefold(), answer.casefold()
        if identity in seen:
            continue
        seen.add(identity)
        difficulty = DIFFICULTY[relation] + (0.0 if early_level else 0.5)
        yield relation, clue, answer, difficulty, row
