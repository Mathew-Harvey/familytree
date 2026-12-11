# A critical review of the site, 11 December 2026

Everything below was found by reading every page as a visitor would (home, Walk back, Deep time, tree, fan, people, lifelines, places, stories, trades, timeline, map, person pages, about, questions, sources) beside the family file. Each line says what was wrong or missing, and what was done about it. "Fixed" means fixed in this round; "Open" means it still needs a decision, research, money or a record.

## 1. Wrong

| # | What | Where | State |
| --- | --- | --- | --- |
| 1.1 | **Elodie's world was set in Christchurch.** She was born in Subiaco, Perth, and swims for Mandurah, Western Australia. Christchurch is where her mum's parents, Brian and Mary, lived and died. | First stop of the Walk back (place, text, pictures); home page ("Nine stops, from Elodie's Christchurch…", "Scroll from Elodie's Christchurch…"); the page description and the text shown when a link is shared ("…to Christchurch now"); README; GROK.md | Fixed |
| 1.2 | The home page's opening line named only Mat's side ("the oyster town, the carpenter's yard, the service cookhouse, the garden city"). Skye's side, the Devon fishermen and the Welsh border were not in it. | Home | Fixed |
| 1.3 | "aged 74–74" when someone lived only part of one year of an era. | Walk back, "Recorded alive in these years" | Fixed |
| 1.4 | The Vancouver chapter said the file records only a death there (Juanita Glenn, 2020). Mathew was born there, a birthplace the family chose to share. | Places → Vancouver | Fixed |
| 1.5 | The Stories page said "Two stories": Wallace Harvey and Brian Bishop, both on Mat's father's and mother's sides. Nothing for Skye's side, the Devon lines, or the Glenns of New Brunswick. | Stories | Fixed (see 3.3) |
| 1.6 | The Epsom chapter is labelled "Atlas · not in the file", but the research notes record Florence Child's birth registration at Epsom in 1910. The public GEDCOM's birth fact has no place, so the site cannot attach her. | Places → Epsom | Open: needs the place on her birth in the private file, then `make_public.py` |

## 2. Missing places

| # | What | State |
| --- | --- | --- |
| 2.1 | **The map knew 18 places.** About 35 places named in the file were never drawn: Perth (Subiaco), Brisbane, Kitchener, Chipman, Saint John, Fredericton, Windsor (Ontario), Quispamsis, Stayner, Kingston, Oeo (Taranaki), Womenswold, Tunstall, Lyminge, Woodnesborough, Bekesbourne, Salcombe Regis, Swanage, Beaumaris, Forden, Llandyssil, Hay, Shrewsbury, Cirencester, Swindon, Wincanton, Waltham Cross, Bristol, St Thomas (Exeter), Ireland, Nova Scotia. So the map showed one marker in Canada, none in Australia, Wales or Ireland. | Fixed: all added to the gazetteer, with Australia, Wales and Ireland filters |
| 2.2 | **Places had no chapter for Elodie's own town**, nor for most of Skye's side: 14 of 19 chapters were Kent, Devon or New Zealand. Missing: Perth and Mandurah; New Brunswick (Chipman and the Salmon River, Saint John, Fredericton: four generations of Glenns); Ontario (Windsor, Kitchener, Stayner, Kingston); the Welsh border (Forden, Hay, Beaumaris); Swindon; Shrewsbury; Sidmouth; Womenswold. Pictures for most were already in `assets/images/`, used only by the life films. | Fixed: chapters added |
| 2.3 | No picture of Perth, Mandurah, Subiaco or Kitchener anywhere on the site. Fourteen openly licensed ones were chosen on Wikimedia Commons (the Mandurah estuary and foreshore, Perth from Kings Park, Subiaco, the founding of Perth in 1829, Berlin/Kitchener in 1907 and 1914, Partridge Island at Saint John). | Open: Wikimedia's image server refuses downloads whose request names no contact. Waiting on Mat's OK to give the site's public address as that contact. Until then Elodie's era uses Vancouver, Kingston and Christchurch pictures. |
| 2.4 | The timeline's world events were British and New Zealand only: nothing for Australia, Canada, Wales or Ireland. | Fixed: Perth founded (1829), the Famine years at Saint John (1847), Confederation (1867), Berlin renamed Kitchener (1916), the Halifax explosion (1917) and others |

## 3. Thin or missing content

| # | What | State |
| --- | --- | --- |
| 3.1 | **The Walk back never mentions Skye's birth line or Carol's parents.** The Millingtons, Griffiths, Kemps of Swindon and Owens of the Welsh border (Rhoda, adopted in 1890; Cyril; John and Marjorie; Ernest, who emigrated to Ontario) are a quarter of Elodie's ancestry and appear in no era's text. | Fixed: woven into the eras where their dates fall |
| 3.2 | **Elodie's own page was the thinnest page on the site**: one sentence. It is the front door of the record. | Fixed: it now says where each of her grandparents' lines came from, how far back each goes, how many ancestors are known in each generation, and links the film |
| 3.3 | Stories were two links to two record pages, not stories. | Fixed: ten written stories, one or more for every line, each with its facts marked confirmed, probable or guess as the file has them |
| 3.4 | Living people's pages left out the work the family gave for them (Mathew a marine scientist and software engineer, Skye a museum curator and event manager, and so on), though it is in the public notes and spoken in their clips. | Fixed: shown as "As the family tells it" |
| 3.5 | Trades: no shoemaker (Robert Hope, John Griffiths), no gardener (Samuel Jenner at Howletts), no railway works (Swindon). | Fixed: shoemaker and gardener added from the record; the railway works stay in the Swindon chapter, since no occupation is recorded |
| 3.6 | There was no single telling of where Elodie comes from. | Fixed: a 15-minute film, "Where you come from", on its own page and on the home page. The story is told in words on screen, with the family's clips, archive pictures, maps and Chopin; a narrator's voice can be added when there is Gemini credit (film/README.md). |

## 4. Clips (from `docs/clip-status.md`, still open)

These need Gemini video credit (about $0.75 a take) and were not touched in this round.

- Two people have no clip: Elizabeth Davey (I116) and John C D Millington (I122, refused twice by the video model).
- Wrong accents in about fifteen clips (Matthew Glenn sounds American, not Irish; Robert Hope English, not North Welsh; Marjorie Griffiths Welsh, not West Country; and others).
- Rhoda Owen's line is cut short ("…and I married Cyril").
- The 22 oldest imagined clips still say their first, plainer lines (about $17 to remake).

## 5. Research leads worth a record (open)

- Brian Bishop's birth certificate (Blean, June quarter 1936, 2a/1791) names his parents: GRO, £12.50.
- Florence Child's parents (mother's maiden name also Child): the 1911 census at Epsom.
- When and how Brian and Mary Bishop went to New Zealand (about 1966, from "44 years in New Zealand"): NZ passenger lists.
- When Ernest Millington left Wales for Ontario.
- Ed and Evaline Hodges: any record at all.
- Whitstable parish registers would settle or overturn the WikiTree Camburn line before 1800.
