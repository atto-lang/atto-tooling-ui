# Inspect saved actor traces

Open [index.html](index.html) in a browser. The sample loads automatically. Paste an event stream, select **Load trace**, then filter by actor or event kind. A cause button focuses the earlier event, clearing the filter if needed.

The viewer accepts the standalone tooling-protocol v1 text format.

```text
v1 TICK ID ACTOR KIND CAUSE
```

Event IDs and ticks preserve all 64 bits. Causes reference earlier events in the same stream. Use `-` for no cause. Invalid input leaves an error and clears the old table.

The page runs offline and keeps traces in memory. Input is limited to 1 Mi UTF-16 code units and 5000 events. Compiler source-span navigation and shared UI packages are future work.

Run the parser and filter tests with `node --test viewer.test.cjs`.
