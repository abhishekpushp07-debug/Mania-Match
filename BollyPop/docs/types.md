# From a level to an event

```mermaid
flowchart LR
  Level -->|clue and answer pairs| Tile
  Tile -->|board or deck| State
  Level -->|initial counters| State
  State -->|player action| GameEvent
  GameEvent -->|animation and sound| Screen
```

**Level** gives the topic, dimensions, move allowance and lives for one puzzle. Every level has at least one pair. A replay cannot change the input through this type.

**Tile** gives a card an identity and a label. A clue points to its answer. An answer tracks progress. A star has no owner.

**State** describes a round in progress or its final outcome. Each cell holds a tile or an empty space. The deck contains tiles only.

**GameEvent** describes one result of a move for a renderer. The recovered guide has eleven kinds of events. The current colour game keeps its own replay format and clears a family when all its members connect.
