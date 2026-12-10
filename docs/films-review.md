# Archive films review, December 2026

Every film in the `films` arrays of `data/eras.json` and `data/lives/*.json` was checked against its source. The check asked three things. Is the film's real date inside the era's years, or the person's lifetime? Is the place the caption names the place on film? Is the title's year the archive's year?

## How it was checked

- **Live and embeddable.** All 60 YouTube ids returned 200 from YouTube oEmbed on 10 December 2026, so none is gone or blocked from embedding. The oEmbed title and channel are the main evidence below. British Pathé, Archives New Zealand and Huntley put the year in their own titles.
- **Descriptions.** Watch-page descriptions were read for three films. YouTube then rate-limited the container, so for the rest the evidence is the oEmbed title plus web searches (BFI, NZ On Screen, Te Ara, IMDb, Periscope Film, News on Screen).
- **The rule applied.** No film exists before 1888, so the Victorian, Georgian, early Georgian and Stuart eras cannot hold film of their own years. Later films that stood in for them were moved to the era of their own date if they fitted there, and removed if they did not. In a person's life, a film made after their death, or a century after their records, was removed.

Evidence links: `oE` means `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<id>&format=json`. `YT` means `https://www.youtube.com/watch?v=<id>`.

## Eras (`data/eras.json`)

| Shown in | Id | Title as shown → as it really is | Year | Place | Verdict | Evidence |
|---|---|---|---|---|---|---|
| now | 68lIwmNdgjo | Christchurch (1974) → Christchurch 1974 (1973) | 1973 | Christchurch, NZ | moved to late-century; title corrected | oE: "Christchurch 1974 (1973)", Archives New Zealand. A 1973 film cannot sit in 2010–2026. |
| late-century | UsD5ogGRv5E | Around Christchurch (1967) | 1967 | Christchurch, NZ (see unverified) | kept | oE: "Around Christchurch (1967)", British Pathé |
| late-century | FxTs8kSCKtI | Notes on a New Zealand City (1971) | 1971 | **Wellington**, not Christchurch | removed | oE; https://blog.planetaryecology.org/2019/08/12/notes-on-a-new-zealand-city-wellington/ ; https://teara.govt.nz/en/node/91709 . An NFU film for the Ministry of Works on the car in Wellington. The caption said Christchurch. |
| late-century | 0K_BKcljhdI | Kent from the air (1965–1975) | 1965–75 | Kent | kept | oE: "Kent Aerials (1965-1975)" |
| late-century | _yE-wA24xJ8 | Decimalisation (1970) | 1970 | Britain | corrected caption (Decimal Day was 15 Feb 1971) | oE |
| late-century | xJw-tylhIEw | Old age pensioners (1970s) | 1970–79 | Britain | kept | oE: "Old Age Pensioners (1970-1979)" |
| postwar | ThzqxycrNLk | Grub à la carte (1957) | 1957 | RAF Digby, Lincolnshire | corrected caption (place added) | YT description: "Digby, Lincolnshire … Jolliffe Trophy", Pathé film ID 1509.15 |
| postwar | Plb-V5U1SHI | Catering course school (1952) | 1952 | London | corrected. It is a civilian catering school (cooks, waiters, barmen), not service catering. | YT description: "Catering course school in London", film ID 1299.18 |
| postwar | 4AlUJUWoIzY | Britain's H-bomb (1957) | 1957 | Christmas Island and the ship Narvik | corrected caption | YT description, film ID 647.24 |
| postwar | Hd65-W0xAjo | Ready for the big bang (1956) | 1956 | Christmas Island | kept | oE: "Selected Originals - Ready For The Big Bang Aka Christmas Island (1956)" |
| postwar | YqaxuRZQmgI | Singapore (1950s) → Princess Alexandra in Singapore (1969) | 1969 | Singapore | moved to late-century; title and caption corrected. The old caption said "before independence", but this is four years after it. | oE: "Princess Alexandra In Singapore (1969)"; https://archivesearch.lib.cam.ac.uk/repositories/2/archival_objects/167735 (visit, August 1969) |
| postwar | 5G71QRZCzq4 | East coast gale disaster (1953) | 1953 | East coast of England | corrected caption (month added) | oE |
| postwar | M5LL8xM85lA | Elizabeth is Queen (1953) | 1953 | London | corrected. It is Pathé's colour cinema film of the Coronation, not television. | oE: "Elizabeth Is Queen (1953 Coronation Documentary)" |
| postwar | p8PVvm71DPk | Christchurch, Garden City (1952) → Christchurch, Garden City of New Zealand (1952) | 1952 | Christchurch | corrected title | oE, Archives New Zealand |
| postwar | a42UnqSKMyo | Housing in New Zealand (1946) | 1946 | New Zealand | corrected caption (dropped the migrant claim the film does not make) | oE: "Housing in New Zealand (1946) [Part 1 of 2]" |
| postwar | QJhxDe3UW-o | Kitchen gadgets (1950) | 1950 | Britain | kept | oE |
| postwar | SfrrBx1tlHo | Children's hospital (1953) | 1953 | Not stated; a Pathé (British) item | corrected. The caption no longer implies it is Ferne's New Brunswick hospital. | oE |
| postwar | zaB61fsSIvA | It happened in Windsor (1940s) → It happened in Windsor: Erie's shore (1940s) | 1940s | Windsor and the Lake Erie shore, Ontario | corrected title, source and caption. It is a promotional film from a collector's "It Happened in Windsor" series. | oE: "It Happened in Windsor - Erie's Shore (1940's Promo Film)", Michael Evans Windsor, Ontario; https://amp.cbc.ca/news/canada/windsor/windsor-films-50s-mike-evans-1.5592880 |
| wars | hghhXhvHLbQ | Women's Land Army (1917) → Autumnal work of the Women's Land Army (1917) | 1917 | England | corrected title | oE |
| wars | EY_VfFUd3VE | Farm life (1922) | 1922 | A farm "somewhere in England" | corrected caption | oE; https://cinemacats.com/?p=19857 |
| wars | wvJErlM29kQ | Two minutes in Kent (1924) | 1924 | Kent | kept | oE; https://learningonscreen.ac.uk/newsonscreen/search/index.php/story/347287 |
| wars | P1N70BwUBck | Funeral of a councillor (1920s) → Funeral of Councillor W. Westcott (1920s) | 1920–29 | Town not given | corrected title. The caption no longer claims horses, bearers or top hats, which could not be checked. | oE: "Funeral Of Councillor W Westcott (1920-1929)" |
| wars | x6sjDqUzOGE | Whitstable oyster season (1938) | 1938 | Whitstable | kept | oE |
| wars | 2kKRrSXSDmg | Whitstable Sea Cadets (1938) | 1938 | Whitstable | kept | oE |
| wars | q-jfrdGFj6g | Harvesting hops in Kent (1930) | 1930 | Kent | kept | oE |
| wars | rzoHyM-Wq4g | Canterbury bombed (1942) → Canterbury bombed (1940) | 1940 by Pathé | Canterbury | corrected. Pathé dates it 1940, but the site called it the June 1942 Baedeker raid. Canterbury was also bombed in October 1940. The caption now gives both. | oE: "Canterbury Bombed (1940)"; https://blogs.kent.ac.uk/specialcollections/2010/10/15/117pm-17th-october-1940/ ; https://learningonscreen.ac.uk/newsonscreen/search/index.php/story/37520 |
| wars | KXmpK2PgqXM | Life in the Blitz (1940) → Britain, 1940: life in the Blitz | 1940 | Britain | corrected title | oE: "1940 Britain: Life in the Blitz", British Pathé |
| wars | D-3C89jRNT0 | The General Strike (1926) | 1926 | Britain | kept | oE |
| wars | bH7AxAOfeIk | Television comes to Alexandra Palace (1938) → TV comes to Alexandra Palace (1938) | 1938 | London | corrected. The caption now says the service began in 1936, Brian's birth year. | oE |
| wars | 7vwCSI8ukv4 | The red trawlers of Brixham (1933) | 1933 | Brixham | kept | oE |
| wars | BqO-fd4ShB0 | Glimpses of New Brunswick (1938) | 1938 (shot 1937) | New Brunswick | corrected source and caption. It is an American MGM FitzPatrick TravelTalk, re-uploaded without licence by a travel channel ("YATRA HELPLINE"). No archive upload was found. | oE; https://pro.imdb.com/title/tt1458560 ; https://davidsullivan.ca/years/1938.html |
| wars | njoqStJAxpg | Nurses (1948) → Trailer: Nurses (1948) | 1948 | Britain | moved to postwar. A 1948 film was sitting in 1914–1944. | oE: "Trailer - Nurses (1948)" |
| edwardian | KwCqHZ-Lq5c | Whitstable Regatta (1910s) | 1910–19 | Whitstable | kept | oE: "Whitstable Regatta (1910-1919)" |
| edwardian | p_99Em8Y7f0 | Edwardian summer (1905–1910) → Time to Remember: Edwardian summer (1905–1910) | footage 1905–10 | Britain | corrected. It is a 1950s Pathé compilation of the period footage, and the caption now says so. | oE |
| edwardian | fGs_WaxLMao | 1890s street scenes → 1890s traffic scenes | 1890s | London | corrected title; the caption now names London | oE: "1890s Traffic Scenes"; https://globalgraphica.com/2014/04/22/video-fascinating-archival-film-footage-of-1890s-london-traffic-scenes |
| edwardian | 29ZN59-bS_s | London street scene (about 1910) | c.1910 | London | corrected caption. The Crab and Winkle line ran from Canterbury to Whitstable and never went to London. | oE: "London Street Scene (c.1910)" |
| edwardian | t9yiG3EUz_A | Queen Victoria's funeral (1901) | 1901 | London and Windsor | kept | oE |
| edwardian | 1csfUZfechY | Building a house (1940s) | 1940–49 | Britain | removed: 1940s film in 1875–1913 | oE: "Building A House (1940-1949)" |
| edwardian | Hs5WBTAzo6s | The village blacksmith (1947) | 1947 | Britain | removed: 1947 film in 1875–1913 | oE |
| edwardian | Y3mhcjYx-l8 | Devon fishing net industry (1911) | 1911 | **Ilfracombe and Hastings** | removed. BFI says this is a compilation: the net making is at Hastings, Sussex, not Devon. "Films by the Year" is a re-upload of BFI material. | oE; https://player.bfi.org.uk/free/film/watch-devonfishing-net-industry-1911-online |
| edwardian | _JTW9N1PlEA | Saint John in the 1920s | 1920s | Saint John, NB | moved to wars (1914–1944) | oE: "1920s Saint John Tourism Video", DiscoverSaintJohn |
| victorian | N9xzDovYm2U | Majestic with her swelling sails (1931) | 1931 | Thames estuary | moved to wars | oE |
| victorian | SwvfpWXlMto | Sailing barges race (1963) | 1963 | Thames and Medway | removed: no Victorian film possible, and the link to Whitstable is too weak to move it to postwar | oE |
| victorian | R2kbwrwpghM | Oyster fishing (1948) | 1948 | Not stated | removed: out of era, and the place could not be checked | oE |
| victorian | XUeCoSRQNoE | Going down! Divers (1939) | 1939 | Not stated | removed: out of era, and nothing ties it to Whitstable | oE: "Going Down! (1939)" |
| victorian | 9MMzZM17Rvw | Gallant Devon fishermen (1921) | 1921 | Devon | moved to wars | oE |
| georgian | rcyzAIkMwrg | English harvest (1938) | 1938 | England | removed: 1938 film in 1775–1836; wars already has farm film | oE: "English Harvest (1938)", BFI |

The now, Victorian, Georgian, early-Georgian and Stuart eras now have no films. The journey page then shows no film section for them.

## Lives (`data/lives/*.json`)

| Shown on | Id | Title as shown → as it really is | Year | Place | Verdict | Evidence / reason |
|---|---|---|---|---|---|---|
| I5 Brian Bishop (1936–2010) | ThzqxycrNLk | Grub à la carte (1957) | 1957 | RAF Digby | corrected caption (place) | YT description |
| I5 | 4AlUJUWoIzY | Britain's H-bomb (1957) | 1957 | Christmas Island | kept | YT description |
| I5 | YqaxuRZQmgI | Singapore (1950s) → Princess Alexandra in Singapore (1969) | 1969 | Singapore | corrected title and caption. 1969 is within his life, and the family's Singapore years are unknown. | oE |
| I5 | UsD5ogGRv5E | Around Christchurch (1967) | 1967 | Christchurch | kept | oE |
| I5 | Supgbx1MCg8 | Chef at work (1957) | 1957 | Britain | kept | oE |
| I6 Mary Regan | 68lIwmNdgjo | Christchurch (1974) → Christchurch 1974 (1973) | 1973 | Christchurch | corrected title | oE |
| I14 Wallace Harvey (b. 1906) | KwCqHZ-Lq5c | Whitstable Regatta (1910s) | 1910s | Whitstable | kept | oE |
| I14 | x6sjDqUzOGE | Whitstable oyster season (1938) | 1938 | Whitstable | kept | oE |
| I14 | aeeZ0K53WKQ | Kent (1946) | 1946 | Kent | kept | oE |
| I15 Florence Harvey (d. 1993) | rzoHyM-Wq4g | Canterbury bombed (1942) → (1940) | 1940 | Canterbury | corrected title and caption | as above |
| I15 | b8OHxdH7q6I | Seaside day (1954) | 1954 | England | kept | oE |
| I17 Thomas Philip Harvey (1882–1925) | hghhXhvHLbQ | Women's Land Army (1917) → Autumnal work of the Women's Land Army (1917) | 1917 | England | corrected title | oE |
| I17 | wvJErlM29kQ | Two minutes in Kent (1924) | 1924 | Kent | kept | oE |
| I18 Julia Camburn (b. 1876) | p_99Em8Y7f0 | Edwardian summer → Time to Remember: Edwardian summer (1905–1910) | 1905–10 | Britain | corrected (compilation noted) | oE |
| I21 Glenn Stevens (b. 1945 Windsor) | zaB61fsSIvA | It happened in Windsor → …: Erie's shore (1940s) | 1940s | Windsor area | corrected | oE |
| I32 Ernest Holmes (1900–1978) | bf5WldbOM08 | The City of Exe: Exeter (1935) | 1935 | Exeter | kept | oE |
| I32 | 83ryJET0VR4 | Apprentice builders (1948) | 1948 | Britain | kept | oE |
| I33 Charlotte Nathan (1901–1981) | 9MMzZM17Rvw | Gallant Devon fishermen (1921) | 1921 | Devon | corrected caption: she turned twenty in 1921, so it was not "her twentieth year" | oE |
| I33 | L6qycKWXxfo | Teignmouth in the 1970s | 1970s | Teignmouth | corrected caption (she died in the Torbay district; Teignmouth is where she grew up) | oE: "Teignmouth 1970s Archive Film 38479", Huntley Film Archives |
| I39 Wallace Camburn (1852–1943) | fGs_WaxLMao | 1890s street scenes → 1890s traffic scenes | 1890s | London | corrected | oE |
| I39 | P1N70BwUBck | Funeral of a councillor → Funeral of Councillor W. Westcott (1920s) | 1920s | not given | corrected | oE |
| I39 | KwCqHZ-Lq5c | Whitstable Regatta (1910s) | 1910s | Whitstable | kept | oE |
| I40 Fanny Kemp (c.1854–1930) | fGs_WaxLMao | 1890s street scenes → 1890s traffic scenes | 1890s | London | corrected | oE |
| I41 William Camburn (1807–1890) | N9xzDovYm2U | Majestic with her swelling sails (1931) | 1931 | Thames | removed: 41 years after his death | oE |
| I41 | XUeCoSRQNoE | Going down! (1939) | 1939 | not stated | removed: 49 years after his death | oE |
| I51 Charles Harvey (1843–1917) | rcyzAIkMwrg | English harvest (1938) | 1938 | England | removed: after his death | oE |
| I51 | q-jfrdGFj6g | Harvesting hops in Kent (1930) | 1930 | Kent | removed: after his death | oE |
| I52 Fanny Jenner (c.1846–?1908) | q-jfrdGFj6g | Harvesting hops in Kent (1930) | 1930 | Kent | removed: after her probable death | oE |
| I58 William Henry Holmes (c.1866–?) | 2v_6NnmEczU | Bricks of old (1938) | 1938 | Britain | corrected caption | oE |
| I58 | jvXYB-pukNw | Modern bricklaying (1948) | 1948 | Britain | removed: the caption itself said "a generation on" | oE |
| I58 | FRpHi7fYR-0 | Sidmouth's new park (1934) | 1934 | Sidmouth | corrected. He had left Sidmouth for Exeter by the 1890s, so it was not his "home town between the wars". | oE |
| I59 Eliza Radford (b. 1868 Sidmouth) | FRpHi7fYR-0 | Sidmouth's new park (1934) | 1934 | Sidmouth | kept | oE |
| I60 Charles Nathan (c.1865–1939) | 9MMzZM17Rvw | Gallant Devon fishermen (1921) | 1921 | Devon | kept | oE |
| I60 | 7vwCSI8ukv4 | The red trawlers of Brixham (1933) | 1933 | Brixham | kept | oE |
| I60 | L6qycKWXxfo | Teignmouth in the 1970s | 1970s | Teignmouth | removed: three decades after his death | oE |
| I61 Annie Hope (c.1866–?1919) | 9MMzZM17Rvw | Gallant Devon fishermen (1921) | 1921 | Devon | kept (her death is not established) | oE |
| I62 Philip Nathan (c.1832–?) | 9MMzZM17Rvw | Gallant Devon fishermen (1921) | 1921 | Devon | removed: he would have been 89 | oE |
| I62 | 7vwCSI8ukv4 | The red trawlers of Brixham (1933) | 1933 | Brixham | removed: he would have been 101 | oE |
| I62 | L6qycKWXxfo | Teignmouth in the 1970s | 1970s | Teignmouth | removed: "a century after the censuses" | oE |
| I63 Ellen Nathan (c.1834–?1914) | 7vwCSI8ukv4 | The red trawlers of Brixham (1933) | 1933 | Brixham | removed: after her probable death | oE |
| I67 Isaac Harvey (c.1807–1869) | rcyzAIkMwrg | English harvest (1938) | 1938 | England | removed | oE |
| I67 | q-jfrdGFj6g | Harvesting hops in Kent (1930) | 1930 | Kent | removed | oE |
| I68 Rebecca Drayson (c.1813–?) | wvJErlM29kQ | Two minutes in Kent (1924) | 1924 | Kent | removed: the caption said "half a century after her last census" | oE |
| I79 Ferne Glenn (1920–2005) | SfrrBx1tlHo | Children's hospital (1953) | 1953 | not her hospital | corrected | oE |
| I79 | njoqStJAxpg | Nurses (1948) → Trailer: Nurses (1948) | 1948 | Britain | corrected. It is a British trailer, not her training. | oE |
| I79 | zaB61fsSIvA | It happened in Windsor → …: Erie's shore (1940s) | 1940s | Windsor area | corrected | oE |
| I79 | eO2rPY2E7g8 | Vintage downtown Fredericton | undated | Fredericton | removed: a slideshow of undated photographs on a hobby channel ("RetroNB"), not film | oE: "Vintage Downtown Fredericton, New Brunswick", RetroNB |
| I80 George Stevens (c.1920–1984) | zaB61fsSIvA | It happened in Windsor → …: Erie's shore (1940s) | 1940s | Windsor area | corrected | oE |
| I81 Leslie Glenn (1883–1952) | BqO-fd4ShB0 | Glimpses of New Brunswick (1938) | 1938 | NB | corrected source and caption (American travelogue, unofficial upload) | as above |
| I81 | lHHACCG9B60 | Out of the forest (1920s) | 1920s | **United States, place not stated** | removed. An American "Fox Hour of Everyday Geography" school film, shown as New Brunswick lumbering. | oE; https://stock.periscopefilm.com/?p=357329 |
| I81 | _JTW9N1PlEA | Saint John in the 1920s | 1920s | Saint John | kept | oE |
| I81 | lP1RzKgXt6s | Canada in the 1930s | 1930s | Canada | kept | oE: "Canada, 1930's - Film 33942", Huntley Film Archives |
| I82 Bella Carlin (1889–1960) | _JTW9N1PlEA | Saint John in the 1920s | 1920s | Saint John | kept | oE |
| I82 | ar-2aUxqHHU | Vintage Saint John | undated | Saint John | removed: undated photographs on a hobby channel, not film | oE: "Vintage Saint John, New Brunswick", RetroNB |
| I83 Joseph Glenn (1849–1929) | BqO-fd4ShB0 | Glimpses of New Brunswick (1938) | 1938 | NB | removed: after his death | oE |
| I83 | lHHACCG9B60 | Out of the forest (1920s) | 1920s | United States | removed: American, place not stated | as above |
| I83 | _JTW9N1PlEA | Saint John in the 1920s | 1920s | Saint John | kept | oE |
| I85 Matthew Glenn (1816–1911) | BqO-fd4ShB0 | Glimpses of New Brunswick (1938) | 1938 | NB | removed: after his death | oE |
| I85 | lHHACCG9B60 | Out of the forest (1920s) | 1920s | United States | removed | as above |
| I85 | _JTW9N1PlEA | Saint John in the 1920s | 1920s | Saint John | removed: after his death | oE |
| I86 Isabella Whitney (1816–1903) | BqO-fd4ShB0 | Glimpses of New Brunswick (1938) | 1938 | NB | removed: the caption said "a generation after her death" | oE |

## Totals

108 film entries (47 in eras, 61 in lives; 60 distinct videos): **32 kept, 39 corrected, 6 moved, 0 replaced, 31 removed.** No new film was added.

## Not verified

- **Watch-page descriptions.** These were read only for ThzqxycrNLk, Plb-V5U1SHI and 4AlUJUWoIzY. The other films rest on the archive's own title and year (from oEmbed) and on web searches. Places that Pathé does not put in its title were not checked against the shot list: Farm life, Funeral of Councillor W. Westcott, Children's hospital, Seaside day, Chef at work, Apprentice builders, Bricks of old, Kitchen gadgets, Trailer: Nurses and Life in the Blitz. The same goes for whether Life in the Blitz is colourised.
- **Around Christchurch (1967).** British Pathé's catalogue page could not be reached to confirm that this is Christchurch, New Zealand, and not Christchurch in Hampshire/Dorset. A National Library of New Zealand record describes a film of about 1967 showing Hagley Park, the Avon and Cathedral Square (https://natlib.govt.nz/records/23234992). The link is probable, not proven.
- **Christchurch 1974 (1973).** Archives New Zealand's upload says 1973. NZ On Screen lists a "Christchurch '74" short dated 1970 (https://www.nzonscreen.com/title/christchurch-74-1970). It may be the same film. The archive's year has been kept.
- **Canterbury bombed.** Pathé says 1940. Whether the footage shows the October 1940 damage or the June 1942 Baedeker raid is not settled.
- **Saint John in the 1920s.** This was uploaded by the city's tourism body. Which archive film it was cut from, and its exact year, are not stated.
- **It happened in Windsor: Erie's shore.** This is a private collector's upload. The decade is his, and how much of the film is Windsor itself, rather than the Lake Erie shore, was not seen.
- **Glimpses of New Brunswick.** It stays as an unofficial upload because no official one (MGM/Warner, Library and Archives Canada or NFB) was found. Replace it if one turns up.
- **Out of scope.** `data/trades.json` and `js/worlds.js` carry their own film lists, which this review did not edit. Several of the same problems recur in `data/trades.json`: "Catering course school" captioned as service catering, "Devon fishing net industry" (actually Hastings and Ilfracombe), "Out of the forest" (American) and the unofficial "Glimpses of New Brunswick". Its other ids were not checked.

## Trades and worlds

This section covers the film lists that the "Out of scope" note above left open: the `films` of each trade in `data/trades.json`, and the `film` and `film2` of each place chapter in `js/worlds.js`. It was done on 10 December 2026.

### How it was checked

- **Live and embeddable.** All 43 YouTube ids (42 already shown, plus the one added) returned 200 from YouTube oEmbed. The Vancouver film's archive.org item has its files, and its embed page returned 200.
- **Watch pages.** YouTube's watch pages were already rate-limited when this check began, so no description was read. The archive's own title and year (from oEmbed) are the main evidence. Where the first review read a description, that is cited.
- **Catalogues.** The container could not open News on Screen (learningonscreen.ac.uk) or most other catalogue sites. Their records were read through web-search results, which quote the record's title, issue, date and place. Those are cited by URL below.
- **The rule applied.** A trade's film must fall inside the trade's own years, shown on its page (for example "1820s–1880s"), and in or near its place, or its caption must name the real place plainly. This is the rule the first review used for eras and lives. No film exists before 1888, so four trades whose years end before film, or long before the films they had, now show no film: mariner (1820s–1880s), fish dealer (1840s–1870s), farm labourer (1830s–1870s) and bricklayer (1860s–1900s). A search for British film of bricklaying before 1910 found nothing to replace them. The page hides the film section when the list is empty.
- **Same verdicts.** The first review's verdicts were applied to the same ids here: "Devon fishing net industry" and "Out of the forest" removed; "Glimpses of New Brunswick" kept as an unofficial upload of an American travelogue; "Catering course school" is a civilian London school.

### Trades (`data/trades.json`)

| Shown in | Id | Title as shown → as it really is | Year | Place | Verdict | Evidence |
|---|---|---|---|---|---|---|
| mariner (1820s–1880s) | N9xzDovYm2U | Majestic with her swelling sails (1931) | 1931 | Thames estuary | removed: 1931 film for 1820s–1880s. Already removed from William Camburn's life. | oE |
| mariner | R2kbwrwpghM | Oyster fishing (1948) | 1948 | Not stated | removed: out of period, and the place is not given (as for the Victorian era) | oE |
| mariner | st6v5oASpxg | Oysters at Whitstable | 1931, or 1930s footage reissued in 1974 | Whitstable | removed: a Movietone newsreel decades after the period | oE: "Oysters at Whitstable", British Movietone; https://learningonscreen.ac.uk/newsonscreen/search/index.php/story/30468 ; https://learningonscreen.ac.uk/newsonscreen/search/index.php/story/626 |
| carpenter (1860s–1990s) | Nwwdpa3YWsY | Boat building (1950) | 1950 | Not stated | corrected caption. It is boatbuilding, not house carpentry. "By hand and eye" could not be checked. | oE |
| carpenter | NGkCrORQ0MM | Soothing woodcarving (1961) → Soothing woodcarving in the English countryside (1961) | 1961 | English countryside | corrected title and caption (carving, not joinery) | oE: "Soothing Woodcarving in the English Countryside (1961) \| Archive highlights" |
| carpenter | lkFew7oPAu8 | Builders at work (1947) | 1947 | Not stated | corrected caption. "A building site of the kind the Harveys ran" had nothing behind it. | oE |
| builder-undertaker (1875–1945) | P1N70BwUBck | Funeral of Councillor W. Westcott (1920s) | 1920–29 | Town not given | corrected caption. It no longer ties the film to the firm or to 1927. | oE: "Funeral Of Councillor W Westcott (1920-1929)" |
| builder-undertaker | 1csfUZfechY | Building a house (1940s) | 1940–49 | Not stated | removed. Pathé gives only the decade. Most of it falls after the firm was sold in 1945, and little house building went on in wartime. | oE: "Building A House (1940-1949)" |
| farmer (1917–1927) | hghhXhvHLbQ | Women's Land Army (1917) → Autumnal work of the Women's Land Army (1917) | 1917 | England | corrected title; the caption says Pathé does not name the farm | oE |
| farmer | EY_VfFUd3VE | Farm life (1922) | 1922 | A farm "somewhere in England" | corrected caption. "Horses, hand tools, long days" is not in the description. | oE; https://cinemacats.com/?p=19857 |
| farmer | q-jfrdGFj6g | Harvesting hops in Kent (1930) | 1930 | Kent | removed: three years after the farm years. "East Kent" is not in Pathé's title. | oE; probably Pathé's "The Hop-Pickers Army", 1 Sep 1930: https://learningonscreen.ac.uk/newsonscreen/search/index.php/story/88613 |
| service-cook (1954–1960s) | ThzqxycrNLk | Grub à la carte (1957) | Dec 1957 | RAF Digby, Lincolnshire | corrected caption (place, trophy, date) | https://learningonscreen.ac.uk/newsonscreen/search/index.php/story/107950 (Pathé News 57/100, 12 Dec 1957, Jolliffe Trophy) |
| service-cook | Plb-V5U1SHI | Catering course school (1952) | 1952 | London | removed: a civilian school, two years before the period, captioned as service training | YT description (first review), film ID 1299.18 |
| service-cook | TI_-0AlEeMU | Army cooks (1960) | 1960 | Army Catering Corps training centre, Aldershot | corrected caption: the Army, not the RAF | oE; https://scoutmagazine.ca/short-film-details-cooking-for-the-british-army-in-1960/ |
| service-cook | 4AlUJUWoIzY | Britain's H-bomb (1957) | 1957 | Christmas Island and the ship Narvik | corrected caption (as in the eras) | YT description (first review), film ID 647.24 |
| service-cook | JrLib_pSB4U | Singapore naval base opened (1938) | Feb 1938 | Singapore | removed: the Royal Navy, sixteen years before the period | oE; https://learningonscreen.ac.uk/newsonscreen/search/index.php/story/95740 |
| service-cook | lNYnxDEIJPk | Feeding the troops in Malaya → Feeding the troops in Malaya (1950–1959) | 1950–59 | Malaya | removed. It is troops in Malaya, not RAF cooks or Singapore, and Pathé gives only the decade. | oE: "Feeding The Troops In Malaya (1950-1959)" |
| chef-lecturer (1970s–1990s) | Supgbx1MCg8 | Chef at work (1957) | 1957 | Britain | removed: thirteen years before the period, and in Britain. Stays on Brian Bishop's life page. | oE |
| chef-lecturer | UsD5ogGRv5E | Around Christchurch (1967) | 1967 | Probably Christchurch, NZ | removed: before the period, and the New Zealand city is probable, not proven | oE |
| chef-lecturer | 68lIwmNdgjo | (added) Christchurch 1974 (1973) | 1973 | Christchurch, NZ | added. The trade had no film left. It is Archives New Zealand's own upload and is already on the site. | oE: "Christchurch 1974 (1973)", Archives New Zealand; https://www.nzonscreen.com/title/christchurch-74-1970 (the National Film Unit made a second "Christchurch 74" in 1973) |
| historian (1948–2000) | x6sjDqUzOGE | Whitstable oyster season (1938) | 1938 | Whitstable | removed: ten years before the period. Stays on Wallace Harvey's life page. | oE |
| historian | pVSgQMgV9h0 | Maundy money at Canterbury (1965) → Maundy money ceremony at Canterbury (1965) | 1965 | Canterbury Cathedral | corrected title and caption | oE; https://production.royalmint.com/royalty/royal-celebrations/maundy-money (1965: Canterbury Cathedral); https://www.kent.ac.uk/news/kentlife/3435/celebrating-the-signing-of-our-royal-charter (charter, 4 Jan 1965) |
| fisherman (1840s–1930s) | 9MMzZM17Rvw | Gallant Devon fishermen (1921) | Nov 1921 | Plymouth | corrected caption. It is an awards story: the crew of the steam trawler Verity are honoured for rescuing a seaplane's crew. It is not boats at work. Charles Nathan was alive in 1921, so "a generation after" was wrong. | oE; https://learningonscreen.ac.uk/newsonscreen/search/index.php/story/82304 (Pathé Gazette 828, 28 Nov 1921) |
| fisherman | 7vwCSI8ukv4 | The red trawlers of Brixham (1933) | Aug 1933 | Off Brixham | corrected caption. Brixham is on Tor Bay, south of Teignmouth, not across a bay from it. | https://learningonscreen.ac.uk/newsonscreen/search/index.php/story/90786 (Pathé Super Sound Gazette 33/67, 21 Aug 1933); https://www.sailing-by.org.uk/?p=1998 |
| fisherman | H_zt3nPDuTs | Old fishermen at Sidmouth (First World War) | 1914–18 | Sidmouth | kept | oE: "Old fishermen work short-handed at Sidmouth, England, during World War I", CriticalPast |
| fisherman | Y3mhcjYx-l8 | Devon fishing net industry (1911) | 1911 | Ilfracombe and Hastings | removed (first review's verdict) | https://player.bfi.org.uk/free/film/watch-devonfishing-net-industry-1911-online |
| fish-dealer (1840s–1870s) | 7vwCSI8ukv4 | The red trawlers of Brixham (1933) | 1933 | Brixham | removed: sixty years after the period. It shows trawlers sailing, not "landing and selling the catch". | as above |
| farm-labourer (1830s–1870s) | rcyzAIkMwrg | English harvest (1938) | 1938 | England | removed: out of period (as for the Georgian era, I51 and I67) | oE: BFI |
| farm-labourer | 5LpMTATMoO0 | A bumper crop (1933) | 1933 | Not stated | removed: out of period | oE |
| farm-labourer | q-jfrdGFj6g | Harvesting hops in Kent (1930) | 1930 | Kent | removed: out of period (as for I51, I52 and I67) | oE |
| bricklayer (1860s–1900s) | 2v_6NnmEczU | Bricks of old (1938) | 1938 | Not stated | removed: three decades after the period. Stays on I58's life page. | oE |
| bricklayer | jvXYB-pukNw | Modern bricklaying (1948) | 1948 | Britain | removed (as for I58) | oE |
| bricklayer | 83ryJET0VR4 | Apprentice builders (1948) | 1948 | Britain | removed: out of period. Stays on I32's life page. | oE |
| nurse (1940s–1980s) | SfrrBx1tlHo | Children's hospital (1953) | 1953 | Not stated; a British Pathé item | corrected caption: not Ferne Glenn's ward | oE |
| nurse | njoqStJAxpg | Nurses (1948) → Trailer: Nurses (1948) | 1948 | Britain | corrected title and caption: a British trailer, not Canadian training | oE: "Trailer - Nurses (1948)" |
| nurse | 6TYaxhGc7MA | A hospital in the 1950s → 1950s UK hospital, nurses and patients | 1950s | United Kingdom | corrected title and caption: British, not Canadian | oE: "1950s UK Hospital, Nurses, Patients, HD from 16mm", Kinolibrary |
| nb-settler (1840s–1950s) | BqO-fd4ShB0 | Glimpses of New Brunswick (1938) | 1938 (shot 1937) | New Brunswick | corrected source ("Archive travelogue" → FitzPatrick TravelTalks (MGM), unofficial upload) and caption | oE: "YATRA HELPLINE"; https://pro.imdb.com/title/tt1458560 |
| nb-settler | lHHACCG9B60 | Out of the forest (1920s) | 1920s | United States, place not stated | removed (first review's verdict) | https://stock.periscopefilm.com/?p=357329 |
| nb-settler | VUqbhMJw1q8 | Canadian logging (1947) | 1947 | Canada, province not stated | corrected caption. "Felling and hauling" could not be checked, and it may not be New Brunswick. | oE |
| nb-settler | _JTW9N1PlEA | Saint John in the 1920s | 1920s | Saint John | kept | oE: "1920s Saint John Tourism Video", DiscoverSaintJohn |

### Place chapters (`js/worlds.js`)

| Shown in | Id | Title as shown → as it really is | Year | Place | Verdict | Evidence |
|---|---|---|---|---|---|---|
| Whitstable (1700s–1950s) | x6sjDqUzOGE | Whitstable Oyster Season (1938) | 1938 | Whitstable | corrected caption. "The opening of the season" and "the smacks, the dredges, the sorting sheds" were not checked against the film. The one 1938 Pathé Gazette oyster story found, "Oysters Again" (5 Sep 1938), is described as girls in bathing suits hauling in oysters. It may or may not be this film. | oE; https://learningonscreen.ac.uk/newsonscreen/search/index.php/story/96345 |
| Whitstable | KwCqHZ-Lq5c | Whitstable Regatta (1910s) | 1910–19 | Whitstable | corrected caption: dropped "a crowd on the beach, boats under sail", which was not checked | oE: "Whitstable Regatta (1910-1919)" |
| Canterbury (about 1890–2000) | b_5_mGtMhSI | Danish King at Canterbury (1952) | May 1952 | Canterbury | corrected caption: King Frederik IX, Colonel-in-Chief of the Buffs, unveils the regiment's memorial window in the cathedral and inspects troops at the barracks | oE; https://learningonscreen.ac.uk/newsonscreen/search/index.php/story/104725 (Pathé News 52/40, 15 May 1952) |
| Christchurch (about 1900–2011) | p8PVvm71DPk | Christchurch, Garden City of New Zealand (1952) | 1952 | Christchurch | kept | oE, Archives New Zealand |
| Singapore (about 1910–1970) | 5dsZr9vIJVw | Singapore before and after the Second World War → … (British Pathé Gems no. 15) | Not given | Singapore | corrected title and caption: a modern Pathé compilation with no single year | oE: "Singapore Before & After WWII \| British Pathé Gems Nº15" |
| Singapore | YqaxuRZQmgI | Princess Alexandra in Singapore (1969) | 1969 | Singapore | kept | oE |
| Vancouver (about 1900–1907) | vancouver-in-1907-1080p (archive.org) | Street scenes filmed in Vancouver in 1907 → Vancouver in 1907 (restored and colourised) | May 1907 | Victoria for the first 2½ minutes, then Vancouver | corrected title, source and caption. It is William Harbeck's streetcar film, colourised with added sound by NASS in 2022. A private uploader mirrored it to archive.org and added the public-domain mark. The source was "Internet Archive". | https://archive.org/metadata/vancouver-in-1907-1080p (timeline: "00:00 Downtown Victoria"); https://globalnews.ca/news/2880963/historic-video-shows-vancouver-and-victoria-in-the-early-1900s/ |

### Totals

46 film entries (39 in trades, 7 in place chapters; 44 distinct films): **4 kept, 22 corrected, 20 removed, 1 added.** Trades: 2 kept, 17 corrected, 20 removed, 1 added. Place chapters: 2 kept, 5 corrected, none removed.

### Found in passing

These touch the eras and lives tables above. Those files were not edited here.

- **Gallant Devon fishermen (9MMzZM17Rvw).** It is an awards story filmed at Plymouth, not boats at work. The captions on I60 ("Devon boats and crews") and I61 ("Devon fishing families after the war") say more than the film shows.
- **The red trawlers of Brixham (7vwCSI8ukv4).** I60's caption says "Brixham, across Tor Bay from Teignmouth". Teignmouth is not on Tor Bay. The film is trawlers sailing off Brixham in August 1933, probably at the regatta.
- **Christchurch 1974 (1973).** NZ On Screen says the National Film Unit made a second "Christchurch 74" in 1973, after the 1970 short. That settles the doubt noted under "Not verified".
- **Grub à la carte.** News on Screen confirms Pathé News 57/100, 12 December 1957, at Digby, for the Jolliffe Trophy.
- **Credits line.** The credits text in `js/main.js` still names British Movietone, whose only film on the site was removed here. It does not name Huntley Film Archives, Kinolibrary, CriticalPast, Discover Saint John, the Windsor collector or the MGM travelogue, which still supply films. It was not edited.

### Not verified here

- **Places Pathé leaves out of its title.** Boat building, Builders at work, Funeral of Councillor W. Westcott, Children's hospital and Canadian logging. The captions now say the place is not given.
- **Army cooks (1960).** The Aldershot place rests on a magazine page that describes a 1960 Pathé film at the Army Catering Corps centre. The YouTube description was not read.
- **Old fishermen at Sidmouth.** CriticalPast's catalogue page was not found. The entry rests on its YouTube title.
- **Whitstable oyster season (1938).** Whether it shows the season's opening, or the "Oysters Again" stunt, is not known.
- **Singapore before and after the Second World War.** The years of the footage in the compilation are not known.
- **Vancouver in 1907.** The NASS copy is a re-edit. No upload by Library and Archives Canada or the City of Vancouver Archives was looked for, because nothing was removed. Replace it if one turns up.
