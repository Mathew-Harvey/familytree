/**
 * GEDCOM 5.5.1 parser and the public-archive model.
 * The browser reads data/tree-public.ged. Nothing in here invents people.
 */

const MONTHS = {
  JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6,
  JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12,
};
const MONTH_NAME = [
  "", "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const STRUCTURAL = new Set([
  "NAME", "SEX", "FAMC", "FAMS", "NOTE", "CHAN", "RIN", "REFN", "OBJE", "SOUR",
]);

const FACT_LABEL = {
  BIRT: "Born",
  DEAT: "Died",
  BURI: "Burial",
  OCCU: "Occupation",
  EVEN: "Event",
  RESI: "Residence",
  EDUC: "Education",
  CHR: "Christening",
  BAPM: "Baptism",
  MARR: "Married",
  NICK: "Known as",
};

/** Places we know how to put on a map. Matching is against the place string in the file. */
const GAZETTEER = [
  {
    id: "memorial-park",
    test: /memorial park cemetery/i,
    label: "Memorial Park Cemetery, Christchurch",
    lat: -43.5292,
    lng: 172.6877,
  },
  {
    id: "whitstable-cemetery",
    test: /whitstable cemetery/i,
    label: "Whitstable Cemetery, Kent",
    lat: 51.3518,
    lng: 1.0312,
  },
  {
    id: "st-cosmus",
    test: /st cosmus|st damian/i,
    label: "St Cosmus and St Damian, Blean",
    lat: 51.3078,
    lng: 1.0436,
  },
  {
    id: "seasalter",
    test: /seasalter/i,
    label: "Seasalter, Kent",
    lat: 51.3447,
    lng: 0.9975,
  },
  {
    id: "harbledown",
    test: /harbledown/i,
    label: "Harbledown, Kent",
    lat: 51.284,
    lng: 1.054,
  },
  {
    id: "eastry",
    test: /eastry/i,
    label: "Eastry registration district, Kent",
    lat: 51.2465,
    lng: 1.3078,
  },
  {
    id: "womenswold",
    test: /womenswold/i,
    label: "Womenswold, Kent",
    lat: 51.2196,
    lng: 1.1887,
  },
  {
    id: "bridge",
    test: /bridge registration district/i,
    label: "Bridge registration district, Kent",
    lat: 51.2454,
    lng: 1.1265,
  },
  {
    id: "blean",
    test: /blean registration district|^blean,/i,
    label: "Blean, Kent",
    lat: 51.306,
    lng: 1.07,
  },
  {
    id: "whitstable",
    test: /whitstable/i,
    label: "Whitstable, Kent, England",
    lat: 51.3607,
    lng: 1.0257,
  },
  {
    id: "canterbury",
    test: /canterbury/i,
    label: "Canterbury, Kent, England",
    lat: 51.2794,
    lng: 1.08,
  },
  {
    id: "christchurch",
    test: /christchurch/i,
    label: "Christchurch, New Zealand",
    lat: -43.531,
    lng: 172.6365,
  },
  {
    id: "sidmouth",
    test: /sidmouth/i,
    label: "Sidmouth, Devon",
    lat: 50.679,
    lng: -3.239,
  },
  {
    id: "teignmouth",
    test: /teignmouth/i,
    label: "Teignmouth, Devon",
    lat: 50.5465,
    lng: -3.495,
  },
  {
    id: "totnes",
    test: /totnes/i,
    label: "Totnes, Devon",
    lat: 50.4312,
    lng: -3.6847,
  },
  {
    id: "newton-abbot",
    test: /newton abbot/i,
    label: "Newton Abbot, Devon",
    lat: 50.529,
    lng: -3.612,
  },
  {
    id: "vancouver",
    test: /vancouver/i,
    label: "Vancouver, British Columbia",
    lat: 49.2827,
    lng: -123.1207,
  },
  {
    id: "england",
    test: /^england$/i,
    label: "England (no town in the file)",
    lat: 52.55,
    lng: -1.46,
    countryOnly: true,
  },
  {
    id: "ash",
    test: /^paramour street, ash$/i,
    label: "Paramour Street, Ash, Kent",
    lat: 51.278,
    lng: 1.279,
  },  {
    id: "bekesbourne",
    test: /bekesbourne/i,
    label: "Bekesbourne, Kent",
    lat: 51.2601,
    lng: 1.1371,
  },
  {
    id: "tunstall",
    test: /^tunstall, kent/i,
    label: "Tunstall, Kent",
    lat: 51.3283,
    lng: 0.7206,
  },
  {
    id: "lyminge",
    test: /^lyminge, kent/i,
    label: "Lyminge, Kent",
    lat: 51.1288,
    lng: 1.0889,
  },
  {
    id: "woodnesborough",
    test: /woodnesborough/i,
    label: "Woodnesborough, Kent",
    lat: 51.2672,
    lng: 1.2975,
  },
  {
    id: "salcombe-regis",
    test: /salcombe regis/i,
    label: "Salcombe Regis, Devon",
    lat: 50.6954,
    lng: -3.2134,
  },
  {
    id: "swanage",
    test: /swanage/i,
    label: "Swanage, Dorset",
    lat: 50.6083,
    lng: -1.9608,
  },
  {
    id: "bristol",
    test: /^bristol/i,
    label: "Bristol",
    lat: 51.4545,
    lng: -2.5879,
  },
  {
    id: "cirencester",
    test: /cirencester/i,
    label: "Cirencester, Gloucestershire",
    lat: 51.7189,
    lng: -1.9686,
  },
  {
    id: "swindon",
    test: /swindon/i,
    label: "Swindon, Wiltshire",
    lat: 51.5558,
    lng: -1.7797,
  },
  {
    id: "wincanton",
    test: /wincanton/i,
    label: "Wincanton, Somerset",
    lat: 51.0559,
    lng: -2.4102,
  },
  {
    id: "waltham-cross",
    test: /waltham cross/i,
    label: "Waltham Cross, Hertfordshire",
    lat: 51.6862,
    lng: -0.0331,
  },
  {
    id: "shrewsbury",
    test: /shrewsbury/i,
    label: "Shrewsbury, Shropshire",
    lat: 52.7073,
    lng: -2.7553,
  },
  {
    id: "forden",
    test: /forden/i,
    label: "Forden, Montgomeryshire",
    lat: 52.6086,
    lng: -3.1383,
    area: "wales",
  },
  {
    id: "llandyssil",
    test: /llandyssil/i,
    label: "Llandyssil, Montgomeryshire",
    lat: 52.5428,
    lng: -3.2036,
    area: "wales",
  },
  {
    id: "hay",
    test: /^hay, brecknockshire/i,
    label: "Hay, Brecknockshire",
    lat: 52.0742,
    lng: -3.126,
    area: "wales",
  },
  {
    id: "beaumaris",
    test: /beaumaris/i,
    label: "Beaumaris, Anglesey",
    lat: 53.2632,
    lng: -4.0918,
    area: "wales",
  },
  {
    id: "wales",
    test: /^wales$/i,
    label: "Wales (no town in the file)",
    lat: 52.35,
    lng: -3.75,
    area: "wales",
    countryOnly: true,
  },
  {
    id: "ireland",
    test: /^ireland$/i,
    label: "Ireland (no town in the file)",
    lat: 53.4,
    lng: -7.9,
    countryOnly: true,
  },
  {
    id: "kent",
    test: /^kent, england$/i,
    label: "Kent (no town in the file)",
    lat: 51.19,
    lng: 0.75,
    countryOnly: true,
  },
  {
    id: "chipman",
    test: /chipman/i,
    label: "Chipman, New Brunswick",
    lat: 46.1689,
    lng: -65.8826,
  },
  {
    id: "saint-john",
    test: /^saint john/i,
    label: "Saint John, New Brunswick",
    lat: 45.2733,
    lng: -66.0633,
  },
  {
    id: "fredericton",
    test: /fredericton/i,
    label: "Fredericton, New Brunswick",
    lat: 45.9636,
    lng: -66.6431,
  },
  {
    id: "quispamsis",
    test: /quispamsis/i,
    label: "Quispamsis, New Brunswick",
    lat: 45.4318,
    lng: -65.9466,
  },
  {
    id: "queens-county",
    test: /^queens county, new brunswick/i,
    label: "Queens County, New Brunswick (no town in the file)",
    lat: 45.98,
    lng: -65.85,
    countryOnly: true,
  },
  {
    id: "new-brunswick",
    test: /^new brunswick, canada$/i,
    label: "New Brunswick (no town in the file)",
    lat: 46.5,
    lng: -66.3,
    countryOnly: true,
  },
  {
    id: "nova-scotia",
    test: /^nova scotia/i,
    label: "Nova Scotia (no town in the file)",
    lat: 45.0,
    lng: -63.2,
    countryOnly: true,
  },
  {
    id: "windsor-ontario",
    test: /windsor, ontario/i,
    label: "Windsor, Ontario",
    lat: 42.3149,
    lng: -83.0364,
  },
  {
    id: "kitchener",
    test: /kitchener/i,
    label: "Kitchener, Ontario",
    lat: 43.4516,
    lng: -80.4925,
  },
  {
    id: "stayner",
    test: /stayner/i,
    label: "Stayner, Ontario",
    lat: 44.4183,
    lng: -80.0986,
  },
  {
    id: "kingston-ontario",
    test: /kingston, ontario/i,
    label: "Kingston, Ontario",
    lat: 44.2312,
    lng: -76.486,
  },
  {
    id: "canada",
    test: /^canada$/i,
    label: "Canada (no town in the file)",
    lat: 46.2,
    lng: -66.0,
    countryOnly: true,
  },
  {
    id: "oeo",
    test: /\boeo\b/i,
    label: "Oeo, Taranaki, New Zealand",
    lat: -39.533,
    lng: 174.0,
  },
  {
    id: "subiaco",
    test: /subiaco/i,
    label: "Subiaco, Perth, Western Australia",
    lat: -31.947,
    lng: 115.824,
  },
  {
    id: "brisbane",
    test: /brisbane/i,
    label: "Brisbane, Queensland",
    lat: -27.4698,
    lng: 153.0251,
  },
];

export function parseGedcom(text) {
  const records = [];
  const stack = [{ level: -1, children: records }];
  const lines = String(text).split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (!raw.trim()) continue;
    const match = raw.match(/^(\d+)\s+(?:(@[^@]+@)\s+)?([A-Za-z0-9_]+)(?:\s(.*))?$/);
    if (!match) {
      throw new Error(`Could not read GEDCOM line ${i + 1}: ${raw}`);
    }
    const level = Number(match[1]);
    const xref = match[2] || null;
    const tag = match[3].toUpperCase();
    const value = match[4] ?? "";
    if ((tag === "CONC" || tag === "CONT") && stack.length > 1) {
      const prev = stack[stack.length - 1];
      prev.value = (prev.value || "") + (tag === "CONT" ? "\n" : "") + value;
      continue;
    }
    const node = { level, xref, tag, value, children: [] };
    while (stack.length > 1 && stack[stack.length - 1].level >= level) stack.pop();
    stack[stack.length - 1].children.push(node);
    stack.push(node);
  }
  return records;
}

function kids(node, tag) {
  return (node.children || []).filter((child) => child.tag === tag);
}

function firstValue(node, tag) {
  return kids(node, tag)[0]?.value || "";
}

function notesOf(node) {
  return kids(node, "NOTE").map((note) => note.value.trim()).filter(Boolean);
}

function parseDate(raw) {
  if (!raw) return null;
  const original = raw.trim();
  let text = original;
  let qualifier = "";
  const prefix = text.match(/^(ABT|ABOUT|BEF|BEFORE|AFT|AFTER|EST|CAL)\s+(.+)$/i);
  if (prefix) {
    const word = prefix[1].toUpperCase();
    qualifier = word === "ABT" || word === "ABOUT" ? "about"
      : word === "BEF" || word === "BEFORE" ? "before"
      : word === "AFT" || word === "AFTER" ? "after"
      : word.toLowerCase();
    text = prefix[2].trim();
  }
  const between = text.match(/^BET(?:WEEN)?\s+(.+?)\s+AND\s+(.+)$/i);
  if (between) {
    const start = parseDate(between[1]);
    const end = parseDate(between[2]);
    if (start?.year || end?.year) {
      const year = start?.year || end?.year;
      const display = `between ${start?.display || between[1]} and ${end?.display || between[2]}`;
      return {
        raw: original,
        sort: start?.sort || end?.sort || null,
        display: qualifier ? `${qualifier} ${display}` : display,
        year,
        month: start?.month || null,
        day: start?.day || null,
        qualifier,
      };
    }
  }
  const span = text.match(/^(\d{3,4})\s*[-–]\s*(\d{3,4})$/);
  if (span) {
    const year = Number(span[1]);
    const endYear = Number(span[2]);
    const display = qualifier ? `${qualifier} ${year}–${endYear}` : `${year}–${endYear}`;
    return {
      raw: original,
      sort: year * 10000 + 101,
      display,
      year,
      month: null,
      day: null,
      qualifier,
    };
  }
  const match = text.match(/^(?:(\d{1,2})\s+)?(?:([A-Z]{3})\s+)?(\d{3,4})$/);
  if (!match) return { raw: original, sort: null, display: original, year: null };
  const day = match[1] ? Number(match[1]) : null;
  const monthToken = match[2] || "";
  const month = monthToken ? MONTHS[monthToken] : null;
  if (monthToken && !month) return { raw: original, sort: null, display: original, year: null };
  const year = Number(match[3]);
  const sort = year * 10000 + (month || 1) * 100 + (day || 1);
  let display = String(year);
  if (month && day) display = `${day} ${MONTH_NAME[month]} ${year}`;
  else if (month) display = `${MONTH_NAME[month]} ${year}`;
  if (qualifier) display = `${qualifier} ${display}`;
  return { raw: original, sort, display, year, month, day, qualifier };
}

function urlsIn(text) {
  if (!text) return [];
  const found = text.match(/https?:\/\/[^\s<>"]+/g) || [];
  return found.map((url) => url.replace(/[),.;]+$/, ""));
}

function readSource(node) {
  const note = notesOf(node).join("\n");
  const publ = firstValue(node, "PUBL");
  const text = firstValue(node, "TEXT");
  // Some sources keep their title on the record line itself ("0 @S22@ SOUR FreeREG, …").
  const title = firstValue(node, "TITL") || (node.value || "").trim();
  return {
    id: node.xref,
    title,
    publ,
    text,
    note,
    urls: [...new Set([...urlsIn(publ), ...urlsIn(note), ...urlsIn(text)])],
  };
}

function readCitation(node, sources) {
  const pointer = (node.value || "").match(/@[^@]+@/)?.[0] || null;
  const source = pointer ? sources.get(pointer) : null;
  const page = firstValue(node, "PAGE");
  const note = notesOf(node).join("\n");
  return {
    id: pointer,
    page,
    note,
    title: source?.title || firstValue(node, "TITL") || "",
    publ: source?.publ || "",
    text: source?.text || "",
    sourceNote: source?.note || "",
    urls: source?.urls || [],
  };
}

function readName(node) {
  const parsed = String(node.value || "").match(/^(.*?)\/(.*?)\/(.*)$/);
  const givn = firstValue(node, "GIVN") || (parsed ? parsed[1].trim() : String(node.value || "").trim());
  const surn = firstValue(node, "SURN") || (parsed ? parsed[2].trim() : "");
  return {
    givn,
    surn,
    type: (firstValue(node, "TYPE") || "").toLowerCase(),
    display: [givn, surn].filter(Boolean).join(" "),
  };
}

function statedLevel(text) {
  if (!text) return null;
  // "Confidence: probable", "Confidence: death and family CONFIRMED",
  // "Confidence: that this identification is PROBABLE". The first level word
  // after the label wins. "not confirmed" does not count.
  const labelled = /confidence:\s*([\s\S]*?)\b(confirmed|probable|guess)\b/gi;
  let match;
  while ((match = labelled.exec(text))) {
    if (!/\bnot\s+$/i.test(match[1])) return match[2].toLowerCase();
  }
  const yearDay = text.match(/\b(?:year|day and month):\s*(confirmed|probable|guess)/i);
  if (yearDay) return yearDay[1].toLowerCase();
  const trailing = text.match(/(?:^|[.;]\s+)(?:(not)\s+)?(confirmed|probable|guess)\s*\.?\s*$/i);
  if (trailing && !trailing[1]) return trailing[2].toLowerCase();
  return null;
}

function confidenceFor(fact, person) {
  const own = [fact.note, ...(fact.citations || []).map((item) => `${item.note || ""} ${item.page || ""}`)].join("\n");
  const stated = statedLevel(own);
  if (stated) {
    const because = {
      confirmed: "The note states the confidence as confirmed.",
      probable: "The note states the confidence as probable.",
      guess: "The note states the confidence as a guess.",
    }[stated];
    return { level: stated, because };
  }
  const low = own.toLowerCase();
  if (/\bconfirmed\b/.test(low) && !/\bnot confirmed\b/.test(low)) {
    return { level: "confirmed", because: "The note on this fact says confirmed." };
  }
  if (/not verif|family stor|none of these is verif/.test(low)) {
    return {
      level: "guess",
      because: "The note calls this a family story and says it is not verified by a record found so far.",
    };
  }
  if (/per family/.test(low)) {
    return {
      level: "probable",
      because: "The note says this is known per family, and no date is recorded.",
    };
  }
  const wikiOnly = fact.citations?.length
    && fact.citations.every((item) => /wikitree/i.test(`${item.title || ""} ${item.publ || ""}`));
  if (wikiOnly) {
    return {
      level: "guess",
      because: "The only source cited is a user-contributed WikiTree page, and the note does not call it confirmed.",
    };
  }
  if (fact.citations && fact.citations.length) {
    return { level: "confirmed", because: "A source is cited on this fact in the GEDCOM." };
  }
  const personNote = (person.notes || []).join(" ").toLowerCase();
  if ((fact.tag === "OCCU" || fact.tag === "NOTE") && /family stor|not verif|none of these is verif/.test(personNote)) {
    return {
      level: "guess",
      because: "No source is attached, and the person's note says these family stories are not verified.",
    };
  }
  return {
    level: "probable",
    because: "This line is in the file with no source of its own.",
  };
}

function notePresentation(note) {
  const low = note.toLowerCase();
  if (/^\s*living\b/.test(low)) return null;
  const stated = statedLevel(note);
  if (stated) {
    return {
      level: stated,
      because: `The note states the confidence as ${stated}.`,
    };
  }
  if (/not verif|family stor|none of these is verif/.test(low)) {
    return {
      level: "guess",
      because: "The note calls this a family story and says it is not verified by a record found so far.",
    };
  }
  if (/deceased/.test(low) && /per family/.test(low)) {
    return {
      level: "probable",
      because: "The note says deceased per family, and no date is recorded.",
    };
  }
  return {
    level: "probable",
    because: "A note is in the file with no source of its own.",
  };
}

function factLabel(fact) {
  if (fact.tag === "BURI" && /cremation/i.test(fact.type || "")) return "Cremation";
  if (fact.tag === "EVEN") return fact.type || "Event";
  return FACT_LABEL[fact.tag] || fact.tag;
}

export function locatePlace(place) {
  if (!place) return null;
  return GAZETTEER.find((entry) => entry.test.test(place.trim())) || null;
}

function factRank(fact) {
  if (fact.date?.sort) return fact.date.sort;
  if (fact.tag === "BIRT") return 1;
  if (fact.tag === "DEAT") return 80000000;
  if (fact.tag === "BURI") return 80000001;
  return 40000000;
}

function lifeYear(person) {
  const years = person.facts
    .filter((fact) => (fact.tag === "BIRT" || fact.tag === "BAPM" || fact.tag === "CHR") && fact.date?.year)
    .map((fact) => fact.date.year);
  return years.length ? Math.min(...years) : null;
}

function yearsLabel(person) {
  if (person.living) return "Living";
  const birth = person.facts.find((fact) => fact.tag === "BIRT" && fact.date?.year);
  const death = person.facts.find((fact) => fact.tag === "DEAT" && fact.date?.year);
  if (birth?.date?.year && death?.date?.year) {
    const start = birth.date.qualifier ? birth.date.display : String(birth.date.year);
    return `${start}–${death.date.year}`;
  }
  if (death?.date?.year) return `died ${death.date.display}`;
  if (person.facts.some((fact) => fact.tag === "DEAT")) {
    if (birth?.date?.year) return `born ${birth.date.display} · deceased, date not recorded`;
    return "Deceased · date not recorded";
  }
  if (birth?.date?.year) return `born ${birth.date.display}`;
  const baptised = person.facts.find((fact) => (fact.tag === "BAPM" || fact.tag === "CHR") && fact.date?.year);
  if (baptised?.date) return `baptised ${baptised.date.display}`;
  if (person.notes.some((note) => /\b(?:deceased|predeceased)\b/i.test(note))) return "Deceased · date not recorded";
  return "No dates in the file";
}

export function buildArchive(gedcomText) {
  const records = parseGedcom(gedcomText);
  const sources = new Map();
  const people = [];
  const families = [];
  const warnings = [];
  let headerName = "";
  let headerNote = "";

  for (const record of records) {
    if (record.tag === "SOUR" && record.xref) sources.set(record.xref, readSource(record));
  }

  for (const record of records) {
    if (record.tag === "HEAD") {
      headerNote = notesOf(record).join("\n");
      const source = kids(record, "SOUR")[0];
      headerName = source ? firstValue(source, "NAME") : "";
    } else if (record.tag === "INDI" && record.xref) {
      const names = kids(record, "NAME").map(readName);
      const primary = names.find((name) => name.type !== "aka") || names[0] || { givn: "", surn: "", display: "" };
      const notes = notesOf(record);
      const facts = [];
      for (const child of record.children) {
        if (STRUCTURAL.has(child.tag) || child.tag.startsWith("_")) continue;
        const fact = {
          tag: child.tag,
          type: firstValue(child, "TYPE"),
          value: child.value || "",
          date: parseDate(firstValue(child, "DATE")),
          place: firstValue(child, "PLAC"),
          note: notesOf(child).join("\n"),
          citations: kids(child, "SOUR").map((source) => readCitation(source, sources)),
        };
        facts.push(fact);
      }
      const famc = kids(record, "FAMC").map((node) => ({
        familyId: node.value,
        pedi: (firstValue(node, "PEDI") || "").toLowerCase(),
      }));
      const fams = kids(record, "FAMS").map((node) => node.value);
      people.push({
        id: record.xref,
        sex: firstValue(record, "SEX"),
        names,
        givn: primary.givn,
        surn: primary.surn,
        aka: names.filter((name) => name.type === "aka").map((name) => name.display).filter(Boolean),
        notes,
        facts,
        famc,
        fams,
        parents: [],
        children: [],
        spouses: [],
        steps: [],
        siblings: [],
      });
    } else if (record.tag === "FAM" && record.xref) {
      const marriage = kids(record, "MARR")[0];
      families.push({
        id: record.xref,
        husb: firstValue(record, "HUSB"),
        wife: firstValue(record, "WIFE"),
        children: kids(record, "CHIL").map((node) => ({
          id: node.value,
          pedi: (firstValue(node, "PEDI") || "").toLowerCase(),
        })),
        marriage: marriage ? {
          tag: "MARR",
          type: "",
          value: "",
          date: parseDate(firstValue(marriage, "DATE")),
          place: firstValue(marriage, "PLAC"),
          note: [...notesOf(marriage), ...notesOf(record)].filter(Boolean).join("\n"),
          citations: kids(marriage, "SOUR").map((source) => readCitation(source, sources)),
        } : null,
      });
    }
  }

  const byId = new Map(people.map((person) => [person.id, person]));

  function addUnique(list, item, keyFn) {
    const key = keyFn(item);
    if (!list.some((existing) => keyFn(existing) === key)) list.push(item);
  }

  for (const family of families) {
    if (family.husb && family.wife && byId.has(family.husb) && byId.has(family.wife)) {
      addUnique(byId.get(family.husb).spouses, { id: family.wife, familyId: family.id }, (item) => item.id + item.familyId);
      addUnique(byId.get(family.wife).spouses, { id: family.husb, familyId: family.id }, (item) => item.id + item.familyId);
    }
    for (const child of family.children) {
      if (!byId.has(child.id)) continue;
      const childPerson = byId.get(child.id);
      const famc = childPerson.famc.find((item) => item.familyId === family.id);
      let pedi = child.pedi || famc?.pedi || "";
      if (child.pedi && famc?.pedi && child.pedi !== famc.pedi) {
        warnings.push(`${child.id} has PEDI ${child.pedi} on the family and ${famc.pedi} on FAMC.`);
        pedi = child.pedi;
      }
      for (const parentId of [family.husb, family.wife]) {
        if (!parentId || !byId.has(parentId)) continue;
        addUnique(childPerson.parents, { id: parentId, pedi, familyId: family.id }, (item) => item.id + item.familyId);
        addUnique(byId.get(parentId).children, { id: child.id, pedi, familyId: family.id }, (item) => item.id + item.familyId);
      }
    }
  }

  for (const person of people) {
    const seen = new Map();
    for (const parentLink of person.parents) {
      const parent = byId.get(parentLink.id);
      if (!parent) continue;
      for (const childLink of parent.children) {
        if (childLink.id === person.id) continue;
        const sameFamily = childLink.familyId === parentLink.familyId;
        const previous = seen.get(childLink.id);
        if (!previous || (sameFamily && previous.kind !== "sibling")) {
          seen.set(childLink.id, { id: childLink.id, kind: sameFamily ? "sibling" : "half" });
        }
      }
    }
    person.siblings = [...seen.values()];
  }

  for (const person of people) {
    const mine = new Set(person.children.map((child) => child.id));
    for (const spouse of person.spouses) {
      const other = byId.get(spouse.id);
      if (!other) continue;
      for (const child of other.children) {
        if (mine.has(child.id)) continue;
        addUnique(person.steps, { id: child.id, viaSpouseId: spouse.id, familyId: child.familyId }, (item) => item.id);
      }
    }
  }

  for (const family of families) {
    if (!family.marriage) continue;
    for (const id of [family.husb, family.wife]) {
      const person = id && byId.get(id);
      if (!person) continue;
      person.facts.push({ ...family.marriage });
    }
  }

  for (const person of people) {
    // The public file marks a living person with a note that starts "Living",
    // and it drops that person's surname. A surname it kept was published
    // on purpose (a deceased ancestor). "DEAT Y" is a death with no date.
    const calledLiving = person.notes.some((note) => /^\s*Living\b/.test(note));
    const calledDeceased = person.notes.some((note) => /\b(?:deceased|predeceased)\b/i.test(note));
    // "1 DEAT Y" is a death with no date. It means deceased, including when the value is only Y.
    const hasDeath = person.facts.some((fact) => fact.tag === "DEAT");
    const birthYear = lifeYear(person);
    const longDead = birthYear != null && birthYear < 1900;
    if (hasDeath || calledDeceased || longDead) person.living = false;
    else if (calledLiving) person.living = true;
    else if (person.surn) person.living = false;
    else person.living = true;

    // A living person's birthplace is shown only where the record says the family chose
    // to share it. The date is never kept.
    person.sharedBirthplace = "";
    if (person.living && person.notes.some((note) => /birthplace shared by the family/i.test(note))) {
      person.sharedBirthplace = person.facts.find((fact) => fact.tag === "BIRT" && fact.place)?.place || "";
    }
    if (person.living) {
      // "Unknown" in a name field is a gap in the record, not a name.
      person.displayName = person.givn && !/^\[?unknown\]?$/i.test(person.givn) ? person.givn : "Name not recorded";
      person.aka = [];
      person.surn = "";
      person.facts.forEach((fact) => {
        fact.date = null;
        fact.place = "";
      });
    } else {
      person.displayName = [person.givn, person.surn].filter(Boolean).join(" ") || person.givn || "Unnamed";
    }

    person.facts = person.facts.map((fact) => {
      const confidence = confidenceFor(fact, person);
      return {
        ...fact,
        label: factLabel(fact),
        confidence: confidence.level,
        because: confidence.because,
      };
    });
    person.publicFacts = person.living ? [] : person.facts;
    person.publicNotes = person.notes.map((text) => {
      const presentation = notePresentation(text);
      return presentation ? { text, ...presentation } : { text, level: null, because: "" };
    });
    person.years = yearsLabel(person);
  }

  const nameCount = new Map();
  for (const person of people) nameCount.set(person.displayName, (nameCount.get(person.displayName) || 0) + 1);
  for (const person of people) {
    if ((nameCount.get(person.displayName) || 0) < 2) continue;
    if (!person.living) {
      const year = person.facts.find((fact) => fact.tag === "BIRT")?.date?.year;
      if (year) {
        person.qualifier = `born ${year}`;
        continue;
      }
    }
    person.qualifier = person.sex === "M" ? "recorded as male" : person.sex === "F" ? "recorded as female" : person.id;
  }

  const elodies = people.filter((person) => person.givn === "Elodie");
  const rootId = elodies[0]?.id || null;
  if (elodies.length !== 1) warnings.push("Expected one person with the given name Elodie.");

  if (rootId) {
    const gen = new Map([[rootId, 0]]);
    const upward = [rootId];
    while (upward.length) {
      const id = upward.pop();
      for (const parent of byId.get(id).parents) {
        const next = gen.get(id) + 1;
        if (!gen.has(parent.id) || gen.get(parent.id) < next) {
          gen.set(parent.id, next);
          upward.push(parent.id);
        }
      }
    }
    let guard = 0;
    let changed = true;
    while (changed && guard++ < 30) {
      changed = false;
      for (const person of people) {
        if (!gen.has(person.id)) continue;
        for (const spouse of person.spouses) {
          if (!gen.has(spouse.id)) {
            gen.set(spouse.id, gen.get(person.id));
            changed = true;
          }
        }
        for (const child of person.children) {
          if (!gen.has(child.id)) {
            gen.set(child.id, gen.get(person.id) - 1);
            changed = true;
          }
        }
      }
    }
    for (const person of people) person.gen = gen.has(person.id) ? gen.get(person.id) : 0;

    const path = new Map([[rootId, "0"]]);
    const queue = [rootId];
    while (queue.length) {
      const id = queue.shift();
      byId.get(id).parents.forEach((parent, index) => {
        if (path.has(parent.id)) return;
        path.set(parent.id, path.get(id) + String.fromCharCode(97 + index));
        queue.push(parent.id);
      });
    }
    guard = 0;
    changed = true;
    while (changed && guard++ < 30) {
      changed = false;
      for (const person of people) {
        if (path.has(person.id)) continue;
        const parentPath = person.parents.map((parent) => path.get(parent.id)).find(Boolean);
        if (parentPath) {
          path.set(person.id, `${parentPath}c`);
          changed = true;
          continue;
        }
        const spousePath = person.spouses.map((spouse) => path.get(spouse.id)).find(Boolean);
        if (spousePath) {
          path.set(person.id, `${spousePath}z`);
          changed = true;
        }
      }
    }
    for (const person of people) person.path = path.get(person.id) || "z";
  }

  return {
    headerName,
    headerNote,
    people,
    byId,
    families,
    sources: [...sources.values()],
    rootId,
    warnings,
  };
}

export function geography(archive) {
  const markers = new Map();
  const paths = [];

  function addHit(placeId, hit) {
    if (!markers.has(placeId)) {
      const meta = GAZETTEER.find((entry) => entry.id === placeId);
      markers.set(placeId, { ...meta, hits: [] });
    }
    markers.get(placeId).hits.push(hit);
  }

  for (const person of archive.people) {
    if (person.living) {
      // A birthplace the family chose to share is a marker, with no date and no line.
      const located = person.sharedBirthplace ? locatePlace(person.sharedBirthplace) : null;
      if (located) {
        addHit(located.id, {
          personId: person.id,
          name: person.displayName,
          fact: "Born (a place the family chose to share)",
          date: "",
          place: person.sharedBirthplace,
          confidence: "confirmed",
          living: true,
        });
      }
      continue;
    }
    const ordered = [...person.publicFacts].sort((a, b) => factRank(a) - factRank(b));
    const points = [];
    for (const fact of ordered) {
      const located = locatePlace(fact.place);
      if (!located) continue;
      addHit(located.id, {
        personId: person.id,
        name: person.displayName,
        fact: fact.label,
        date: fact.date?.display || "",
        place: fact.place,
        confidence: fact.confidence,
      });
      if (!points.length || points[points.length - 1].id !== located.id) {
        points.push({ ...located, fact: fact.label, date: fact.date?.display || "" });
      }
    }
    if (points.length >= 2) {
      paths.push({
        personId: person.id,
        name: person.displayName,
        points,
      });
    }
    if (person.notes.some((note) => /paramour street,\s*ash/i.test(note))) {
      addHit("ash", {
        personId: person.id,
        name: person.displayName,
        fact: "Named in a note",
        date: "1917",
        place: "Paramour Street, Ash",
        confidence: "probable",
      });
    }
    if (person.notes.some((note) => /singapore/i.test(note))) {
      const id = "singapore";
      if (!markers.has(id)) {
        markers.set(id, {
          id,
          label: "Singapore",
          lat: 1.2905,
          lng: 103.852,
          unverified: true,
          hits: [],
        });
      }
      markers.get(id).hits.push({
        personId: person.id,
        name: person.displayName,
        fact: "Family story",
        date: "",
        place: "Singapore",
        confidence: "guess",
      });
    }
  }

  return {
    markers: [...markers.values()],
    paths,
  };
}

export function parsePeopleMarkdown(markdown) {
  const sections = [];
  let current = null;
  for (const line of String(markdown).split(/\n/)) {
    if (line.startsWith("## ")) {
      if (current) sections.push(current);
      const heading = line.slice(3).trim();
      const match = heading.match(/^([^(]+?)(?:\s*\((.*)\))?$/);
      current = {
        heading,
        name: (match?.[1] || heading).trim(),
        caption: (match?.[2] || "").trim(),
        lines: [],
      };
    } else if (current) {
      current.lines.push(line);
    } else if (!sections.preamble) {
      sections.preamble = sections.preamble || [];
    }
  }
  if (current) sections.push(current);
  const preamble = [];
  // Recover the intro that sat above the first heading. Re-scan briefly.
  const first = String(markdown).split(/\n## /)[0].replace(/^# .+\n?/, "").trim();
  return { preamble: first, sections };
}

function matchSection(person, sections) {
  const exact = sections.find((item) => item.name === person.displayName || item.name === person.givn);
  if (exact) return exact;
  if (person.surn) {
    const named = sections.find((item) => item.name.includes(person.givn) && item.name.includes(person.surn));
    if (named) return named;
  }
  if (person.living || !person.displayName) return null;
  // A heading that starts @I…@ is one person's entry. Do not reuse it for
  // someone who is only mentioned in that entry.
  // A research-round heading ("Round 6b: Mary's Devon lines…") is a log, not a person's entry.
  return sections.find((item) => {
    if (/^Round\b/i.test(item.name) || /^Relatives named/i.test(item.name)) return false;
    const otherPerson = /^@I\d+@/.test(item.name)
      && !(item.name.includes(person.givn) && (!person.surn || item.name.includes(person.surn)));
    if (otherPerson) return false;
    return item.lines.join("\n").includes(person.displayName);
  }) || null;
}

export function attachNarratives(archive, markdown) {
  const parsed = parsePeopleMarkdown(markdown);
  archive.peoplePreamble = parsed.preamble;
  for (const person of archive.people) {
    const section = matchSection(person, parsed.sections);
    person.narrative = section
      ? { heading: section.heading, caption: section.caption, body: section.lines.join("\n").trim() }
      : null;
  }
  return archive;
}

export function generationLabel(gen) {
  if (gen <= 0) return "Elodie's generation";
  if (gen === 1) return "Parents and their generation";
  if (gen === 2) return "Grandparents and their generation";
  if (gen === 3) return "Great-grandparents";
  return "Further back";
}
