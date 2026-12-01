const kinds = new Set(["send", "receive", "timer"]);
const maxU64 = (1n << 64n) - 1n;

function parseTrace(source) {
  if (source.length > 1024 * 1024) throw new Error("Trace exceeds 1 Mi UTF-16 code units.");
  const rows = [];
  const ids = new Set();
  let lastTick = 0n;
  function integer(field, line) {
    if (!/^\d{1,20}$/.test(field)) throw new Error(`Line ${line}: invalid integer.`);
    const value = BigInt(field);
    if (value > maxU64) throw new Error(`Line ${line}: integer out of range.`);
    return value;
  }
  for (const [index, text] of source.split(/\r?\n/).entries()) {
    const line = index + 1;
    const trimmed = text.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const [version, tickField, idField, actor, kind, causeField, ...rest] = trimmed.split(/\s+/);
    if (version !== "v1" || rest.length || causeField === undefined ||
        !/^[A-Za-z0-9_.-]+$/.test(actor) || !kinds.has(kind)) {
      throw new Error(`Line ${line}: expected v1 TICK ID ACTOR KIND CAUSE.`);
    }
    const tick = integer(tickField, line);
    const id = integer(idField, line).toString();
    const cause = causeField === "-" ? null : integer(causeField, line).toString();
    if (tick < lastTick || id === "0" || ids.has(id)) {
      throw new Error(`Line ${line}: invalid tick or repeated event ID.`);
    }
    if (cause !== null && !ids.has(cause)) {
      throw new Error(`Line ${line}: cause must reference an earlier event.`);
    }
    if (rows.length === 5000) throw new Error("Trace exceeds 5000 events.");
    rows.push({tick: tick.toString(), id, actor, kind, cause});
    ids.add(id);
    lastTick = tick;
  }
  return rows;
}

function visibleRows(rows, filter) {
  const needle = filter.trim().toLowerCase();
  return rows.filter(row => row.actor.toLowerCase().includes(needle) || row.kind.includes(needle));
}

function mount(doc) {
  const source = doc.querySelector("#source");
  const filter = doc.querySelector("#filter");
  const form = doc.querySelector("#load");
  const status = doc.querySelector("#status");
  const body = doc.querySelector("#events");
  let rows = [];

  function render() {
    const shown = visibleRows(rows, filter.value);
    const fragment = doc.createDocumentFragment();
    for (const row of shown) {
      const tr = doc.createElement("tr");
      tr.id = `event-${row.id}`;
      tr.tabIndex = -1;
      for (const value of [row.tick, row.id, row.actor, row.kind]) {
        const td = doc.createElement("td");
        td.textContent = value;
        tr.append(td);
      }
      const cause = doc.createElement("td");
      if (row.cause === null) {
        cause.textContent = "—";
      } else {
        const link = doc.createElement("button");
        link.type = "button";
        link.textContent = row.cause;
        link.setAttribute("aria-label", `Go to cause event ${row.cause}`);
        link.addEventListener("click", () => {
          const target = `event-${row.cause}`;
          if (!doc.getElementById(target)) {
            filter.value = "";
            render();
          }
          doc.getElementById(target)?.focus();
        });
        cause.append(link);
      }
      tr.append(cause);
      fragment.append(tr);
    }
    body.replaceChildren(fragment);
    status.classList.remove("status-error");
    status.textContent = `${shown.length} of ${rows.length} events`;
  }

  function load() {
    try {
      rows = parseTrace(source.value);
      render();
    } catch (error) {
      rows = [];
      body.replaceChildren();
      status.classList.add("status-error");
      status.textContent = error.message;
    }
  }

  form.addEventListener("submit", event => { event.preventDefault(); load(); });
  filter.addEventListener("input", () => {
    if (!status.classList.contains("status-error")) render();
  });
  load();
}

if (typeof module !== "undefined") module.exports = {parseTrace, visibleRows};
if (typeof document !== "undefined") mount(document);
