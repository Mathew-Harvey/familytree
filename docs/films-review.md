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
