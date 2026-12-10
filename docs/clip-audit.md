# Clip audit

Made by `node scripts/clip-audit.mjs` on 2026-12-10. Every clip is transcribed, listened to for its accent, and watched by a Gemini model for anachronisms, invented writing, glitches and (for a photo clip) a face that does not match the photo. The model's findings are a second opinion to check by eye, not a verdict.

134 people: 43 with a clip (20 from family photos, 23 imagined), 91 without. 36 clips flagged.

## Without a clip

| Id | Name | Why |
| --- | --- | --- |
| I8 | Jannet | Living: a clip is made only from a family photo, and none has been given. |
| I11 | Liz | Living: a clip is made only from a family photo, and none has been given. |
| I12 | Ted | Living: a clip is made only from a family photo, and none has been given. |
| I23 | Richard | Living: a clip is made only from a family photo, and none has been given. |
| I28 | Matthew | Living: a clip is made only from a family photo, and none has been given. |
| I29 | Henry | Living: a clip is made only from a family photo, and none has been given. |
| I30 | Charlie | Living: a clip is made only from a family photo, and none has been given. |
| I31 | Jemima | Living: a clip is made only from a family photo, and none has been given. |
| I34 | Peter | Living: a clip is made only from a family photo, and none has been given. |
| I35 | Jean | Living: a clip is made only from a family photo, and none has been given. |
| I36 | Anthony | Living: a clip is made only from a family photo, and none has been given. |
| I37 | [Unknown] Bishop | No clip yet. |
| I38 | [Unknown] Stevenson | No clip yet. |
| I54 | Grace Alice Harvey | No clip yet. |
| I55 | Frank Richard Harvey | No clip yet. |
| I56 | Ruth Rebecca Harvey | No clip yet. |
| I57 | Israel Harvey | No clip yet. |
| I58 | William Henry Holmes | No clip yet. |
| I59 | Eliza Radford | No clip yet. |
| I60 | Charles Nathan | No clip yet. |
| I61 | Annie Hope | No clip yet. |
| I62 | Philip Nathan | No clip yet. |
| I63 | Ellen Nathan | No clip yet. |
| I64 | Rebecca Nathan | No clip yet. |
| I65 | William Radford | No clip yet. |
| I66 | Elizabeth Denner | No clip yet. |
| I67 | Isaac Harvey | No clip yet. |
| I68 | Rebecca Drayson | No clip yet. |
| I69 | Eliza Harvey | No clip yet. |
| I70 | Mercy Harvey | No clip yet. |
| I71 | Thomas Harvey | No clip yet. |
| I72 | John Harvey | No clip yet. |
| I73 | James Head Harvey | No clip yet. |
| I74 | Sarah Ann Harvey | No clip yet. |
| I75 | Rebecca Harvey | No clip yet. |
| I76 | Ruth Harvey | No clip yet. |
| I77 | Israel Harvey | No clip yet. |
| I78 | Olive Weston Harvey | No clip yet. |
| I79 | Ferne Rita Glenn | No clip yet. |
| I80 | George Colman Stevens | No clip yet. |
| I81 | Leslie David Glenn | No clip yet. |
| I82 | Isobel Carlin | No clip yet. |
| I83 | Joseph John Josiah Glenn | No clip yet. |
| I84 | Jennie Fulton | No clip yet. |
| I85 | Matthew Glenn | No clip yet. |
| I86 | Isabella Whitney | No clip yet. |
| I87 | Cheryl | Living: a clip is made only from a family photo, and none has been given. |
| I88 | Whitney | Living: a clip is made only from a family photo, and none has been given. |
| I89 | Bernice Rena Glenn | No clip yet. |
| I90 | Hollie Josiah Glenn | No clip yet. |
| I91 | Matilda Jane Glenn | No clip yet. |
| I92 | Muriel Annie Glenn | No clip yet. |
| I93 | Everett Leslie Glenn | No clip yet. |
| I94 | Otty Edwin Glenn | No clip yet. |
| I95 | Juanita Constance Glenn | No clip yet. |
| I96 | Helen Glenn | No clip yet. |
| I97 | Vernon Glenn | No clip yet. |
| I98 | William Quested Harvey | No clip yet. |
| I99 | Mary Harvey | No clip yet. |
| I100 | William Harvey | No clip yet. |
| I101 | Sarah Beer | No clip yet. |
| I102 | Isaac Harvey | No clip yet. |
| I103 | Ernest Millington | No clip yet. |
| I104 | Teena Millington | No clip yet. |
| I107 | Samuel Jenner | No clip yet. |
| I108 | Eliza Jenner | No clip yet. |
| I109 | William Radford | No clip yet. |
| I110 | Harriet Radford | No clip yet. |
| I111 | William Denner | No clip yet. |
| I112 | Mary Denner | No clip yet. |
| I113 | William Radford | No clip yet. |
| I114 | Susan Webber | No clip yet. |
| I115 | Robert Hope | No clip yet. |
| I116 | Elizabeth Davey | No clip yet. |
| I117 | Trevor | Living: a clip is made only from a family photo, and none has been given. |
| I119 | Tori | Living: a clip is made only from a family photo, and none has been given. |
| I120 | Cyril Frederick Millington | No clip yet. |
| I121 | Rhoda Winifred W Owen | No clip yet. |
| I122 | John C D Millington | No clip yet. |
| I123 | Marjorie T V Griffiths | No clip yet. |
| I124 | Evaline Hodges | No clip yet. |
| I126 | Albert William Griffiths | No clip yet. |
| I127 | Ellen Selina Kemp | No clip yet. |
| I128 | John Griffiths | No clip yet. |
| I129 | Alice Unknown | No clip yet. |
| I130 | Tomozine Unknown | No clip yet. |
| I131 | Mary M Owen | No clip yet. |
| I132 | Maurice Owen | No clip yet. |
| I133 | Daphne Jean Kingsbury | No clip yet. |
| I134 | Roy | Living: a clip is made only from a family photo, and none has been given. |
| I135 | Julie | Living: a clip is made only from a family photo, and none has been given. |

## Flagged

| Id | Name | Words meant | Words heard | Accent asked → heard | Problems |
| --- | --- | --- | --- | --- | --- |
| I1 | Mathew | Hello. I'm Mathew, a software engineer. | Hello, I'm Matthew, a software engineer. (0 off) | an Australian accent → Australian (fits) | A geometric logo appeared on the front of the cap that was not present in the original photo.; The hand appearing to wave looks unnaturally generated and stiff. |
| I2 | Emma | Hello. I'm Emma. | Hello. I'm Emma. (0 off) | an Australian accent → General American (WRONG) |  |
| I4 | Karen | Hello. I'm Karen. | Hello. I'm Karen. (0 off) | a New Zealand accent → General American (WRONG) | Abrupt jump cut at the end of the video to a cropped frame with a white border artifact. |
| I5 | Brian Bishop | Hello. I'm Brian Bishop, a chef. Mary and I came out to New Zealand in the sixties. | Hello, I'm Brian Bishop, a chef lecturer here in Christchurch. (10 off) | a plain English accent from Kent in the south-east of England (he grew up in England and came to New Zealand as a grown man), not a New Zealand accent → New Zealand (WRONG) | The spoken dialogue does not match the prompt; he says 'a chef lecturer here in Christchurch' instead of 'a chef. Mary and I came out to New Zealand in the sixties.' |
| I6 | Mary Regan | Hello. I'm Mary Regan, from Devon. | Hello, I'm Mary Regan, I'm from Devon. (1 off) | an English West Country accent softened by many years in New Zealand → RP (WRONG) |  |
| I7 | Phil Harvey | Hello. I'm Phil Harvey, Wallace's son. The big freeze of sixty-three ruined Whitstable's oyster beds. | Hello, I'm Phil Harvey from Whitstable where the oyster trade was fading, and men turned to building. (12 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | The spoken dialogue does not match the specified script.; The voice lacks the requested broad Kentish accent. |
| I9 | Dot | Hello. I'm Dot. | Hello, I'm Dot. (0 off) | an English accent → General American (WRONG) |  |
| I10 | Joel | Hello. I'm Joel. | Hello. I'm Joel. (0 off) | an English accent → General American (WRONG) |  |
| I13 | Jenny | Hello. I'm Jenny. | Hello, I'm Jenny. (0 off) | a New Zealand accent → RP (WRONG) |  |
| I14 | Wallace Harvey | Hello. I'm Wallace Harvey, builder and undertaker, like my grandfather, and Steward of the Manor of Whitstable. | Hello, I'm Wallace Harvey, a carpenter, builder, and undertaker, and a local historian here in Whitstable. (10 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | The spoken dialogue differs from the prompt, stating 'a carpenter, builder and undertaker, and a local historian here in Whitstable' instead of 'builder and undertaker, like my grandfather, and Steward of the Manor of Whitstable.'; The speaker uses a polished Received Pronunciation accent rather than the requested broad Kentish country accent. |
| I15 | Florence Josephine Harvey | Hello. I'm Florence Josephine Harvey, Wallace's wife. Our Phil watches the planes fighting over Whitstable. | Hello, I'm Florence Josephine Harvey, here in Whitstable, where women kept shop and house and in wartime did men's work. (15 off) | a plain south-east English accent of Surrey and Kent, not a polished or RP voice → RP (close) | The spoken dialogue does not match the script specified in the prompt. |
| I16 | Rosemary | Hello. I'm Rosemary. | Hello, I'm Rosemary. (0 off) | an English accent → General American (WRONG) | Severe resolution drop and visual glitch in the final frame.; The hand wave is awkwardly cropped and slightly distorted near the frame edge. |
| I17 | Thomas Philip Harvey | Hello. I'm Thomas Philip Harvey, a farm labourer's son from the downs, married to a Whitstable builder's daughter. | Hello, I'm Thomas Philip Harvey, here in Whitstable, where men work the oyster beds, the harbor, and the boatyards. (13 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | The spoken dialogue differs significantly from the specified script.; The waving hand shows subtle AI morphing artifacts. |
| I18 | Julia Camburn | Hello. I'm Julia Camburn, now Mrs Harvey. Our baby is Wallace, like my father, the builder. | Hello, I'm Julia Camborne from Whitstable where most women kept house for the dredgers or went into service. (14 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | The spoken dialogue does not match the requested script in the prompt.; The voice uses a modern, standard accent rather than a broad Kentish country accent. |
| I24 | Susan | Hello. I'm Susan. | Hello, I'm Susan. (0 off) | a Canadian accent → RP (WRONG) |  |
| I26 | Peigi | Hello. I'm Peigi. | Hello. I'm Peggy. (1 off) | a Canadian accent → RP (WRONG) | The video abruptly cuts to a cropped, low-resolution static photo at the end (around 00:08). |
| I32 | Ernest C Holmes | Hello. I'm Ernest Holmes, a bricklayer's son from Exeter, and I'm to marry Charlotte Nathan. | Hello. I'm Ernest Holmes, here in Newton Abbot, where many men worked for the Great Western Railway. (13 off) | a broad Devon accent, a rolling West Country burr → RP (WRONG) | The spoken dialogue differs completely from the requested script.; The speaker's voice lacks the requested broad Devon accent. |
| I33 | Charlotte L M Nathan | Hello. I'm Charlotte Nathan, a Teignmouth fisherman's daughter. My mother came here from Wales. | Hello, I'm Charlotte Nathan, from Tynemouth, where girls went into service, the shops, or the seaside hotels. (13 off) | a broad Devon accent, a rolling West Country burr → English northern (close) | The spoken dialogue does not match the script provided in the prompt.; The voice lacks the requested broad Devon accent. |
| I39 | Wallace Camburn | Good day. I'm Wallace Camburn. My father went to sea; I took up the saw and plane. | Good day. I'm Wallace Camburn, a carpenter, then a builder and undertaker here in Whitestable. (11 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | The spoken dialogue does not match the script provided in the prompt ("a carpenter, then a builder and undertaker here in Whitstable" instead of "My father went to sea; I took up the saw and plane."). |
| I40 | Fanny Kemp | Good day. I'm Fanny Kemp. I married Wallace Camburn, the carpenter, and we've a daughter, Julia. | Good day, I'm Fanny Kemp from Whitstable, where most women kept house for the dredgers, all went into service. (14 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | Spoken dialogue differs significantly from the requested script in the prompt. |
| I41 | William Camburn | Good day. I'm William Camburn, a mariner. The railway runs from our harbour up to Canterbury. | Good day. I'm William Cambon, a mariner here in Whitstable. (10 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | Dialogue differs from prompt: the character omits the sentence about the Canterbury railway, saying 'here in Whitstable' instead. |
| I42 | Elizabeth Carr | Good day. I'm Elizabeth Carr, Whitstable born. This summer they crowned our young Queen Victoria. | Good day, I'm Elizabeth Carr, from Whitstable where most women kept house for the dredgers, or went into service. (11 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | Spoken dialogue differs significantly from the requested script text.; Voice accent sounds refined rather than broad Kentish dialect. |
| I43 | James Camburn | Good day. I'm James Camburn. The Whitstable dredgers have their own Company, made by Act of Parliament. | Good day, I'm James Camburn from Whitstable, where men dredged oysters or sailed the hoys to London. (11 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) |  |
| I44 | Elizabeth Kemp | Good day. I'm Elizabeth Kemp, wife to James Camburn. With this long war, bread is dear. | Good day. I'm Elizabeth Kemp from Whitstable, where most women kept house for the dredgers, or went into service. (14 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | Spoken dialogue does not match the prompt script.; Accent is modern standard British rather than a broad Kentish dialect. |
| I45 | James Camburn | Good day. I'm James Camburn of Blean, and this is the year I marry Elizabeth Kemp. | Good day. I'm James Camburn, from Blean, where folk work the farms and the Blean Woods above the sea. (12 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | The spoken dialogue differs completely from the requested script about marrying Elizabeth Kemp. |
| I46 | Elizabeth Kemp | Good day. I'm Elizabeth Kemp. On the beach here, poor folk gather copperas stones, paid by the bushel. | Good day, I'm Elizabeth Kemp from Whitstable, where women and children gathered copper stones on the beach. (9 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | The spoken text does not match the prompt script.; The hand and fingers warp during the waving gesture.; The voice uses a modern standard RP accent rather than a broad Kentish country accent. |
| I47 | Robert Camburn | Good day. I'm Robert Camburn. Whitstable oysters go up the river to London by hoy. | Good day. I'm Robert Camburn, from Whitstable, where men dredged oysters, or sailed the hoys to London. (9 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | Spoken dialogue differs slightly from the exact scripted prompt. |
| I48 | Ann Baker | Good day. I'm Ann Baker, wife to Robert Camburn. We were wed at Seasalter church. | Good day, I'm Anne Baker from Whitstable where women and children gathered copper stones on the beach. (12 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | The spoken dialogue differs significantly from the prompt script. |
| I49 | Robert Camburn | Good day. I'm Robert Camburn. From the hill here you can see Canterbury's great cathedral. | Good day. I'm Robert Camburn from Harbledown where most folk work the farms and orchards above Canterbury. (11 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | The spoken dialogue does not match the prompt script.; The accent is standard polished British rather than a broad Kentish country accent. |
| I50 | Mary Davy | Good day. I'm Mary Davy. Not long since, the great storm threw down thousands of trees in Kent. | Good day, I'm Mary Davey from Hobbledown, where most folk work the farms and orchards above Canterbury. (13 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | The spoken audio does not match the prompt script, delivering a different dialogue line. |
| I51 | Charles Harvey | Good day. I'm Charles Harvey, a farm labourer. Mother, Ruth and I live at Telegraph Cottages. | Good day. I'm Charles Harvey, a farm laborer, here in Woman's Wold. (7 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | The spoken dialogue deviates from the prompt by omitting 'Mother, Ruth and I live at Telegraph Cottages' and adding 'here in Womenswold'. |
| I52 | Fanny Jenner | Good day. I'm Fanny Jenner, a gardener's daughter, in service here at Barham. | Good day, I'm Fanny Jenner, a servant from Tunstall here in Barum. (6 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | Spoken dialogue deviates from the requested script. |
| I53 | Charles Albert Harvey | Hello. I'm Charles Albert Harvey. They're sinking a coal pit at Snowdown, just across the fields. | Hello, I'm Charles Albert Harvey, from Women's Wold, where most men still worked on the farms. (10 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | The spoken dialogue does not match the script in the prompt, stating 'from Womenswold, where most men still worked on the farms' instead of 'They're sinking a coal pit at Snowdown, just across the fields.'; The spoken line uses the past tense ('worked') which is anachronistic for a character speaking in 1908 about his present day. |
| I118 | Charlotte | Hello. I'm Charlotte. | Hello. I'm Charlotte. (0 off) | a New Zealand accent → RP (WRONG) |  |
| I125 | Edward Hodges | Hello. I'm Ed Hodges, Daphne's father. Here I am, a young army officer. | Hello, I'm Ed Hodges. (9 off) | a Canadian accent → RP (WRONG) | Audio cuts off prematurely, omitting the second half of the requested sentence. |
| I136 | Mike | Hello. I'm Mike. | Hello, I'm Mike. (0 off) | an English accent → General American (WRONG) | The person does not wave. |

## Every clip

| Id | Name | Kind | Says | Accent asked → heard | Watched |
| --- | --- | --- | --- | --- | --- |
| I1 | Mathew  | photo | Hello, I'm Matthew, a software engineer. | an Australian accent → Australian (fits) | flagged: A geometric logo appeared on the front of the cap that was not present in the original photo.; The hand appearing to wave looks unnaturally generated and stiff. |
| I2 | Emma  | photo | Hello. I'm Emma. | an Australian accent → General American (WRONG) | flagged |
| I3 | David  | photo | Hello. I'm David. | an English accent → RP (fits) | ok |
| I4 | Karen  | photo | Hello. I'm Karen. | a New Zealand accent → General American (WRONG) | flagged: Abrupt jump cut at the end of the video to a cropped frame with a white border artifact. |
| I5 | Brian Bishop 1936–2010 | imagined | Hello, I'm Brian Bishop, a chef lecturer here in Christchurch. (10 off) | a plain English accent from Kent in the south-east of England (he grew up in England and came to New Zealand as a grown man), not a New Zealand accent → New Zealand (WRONG) | flagged: The spoken dialogue does not match the prompt; he says 'a chef lecturer here in Christchurch' instead of 'a chef. Mary and I came out to New Zealand in the sixties.' |
| I6 | Mary Regan 1937–2026 | photo | Hello, I'm Mary Regan, I'm from Devon. (1 off) | an English West Country accent softened by many years in New Zealand → RP (WRONG) | flagged |
| I7 | Phil Harvey  | imagined | Hello, I'm Phil Harvey from Whitstable where the oyster trade was fading, and men turned to building. (12 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | flagged: The spoken dialogue does not match the specified script.; The voice lacks the requested broad Kentish accent. |
| I9 | Dot  | photo | Hello, I'm Dot. | an English accent → General American (WRONG) | flagged |
| I10 | Joel  | photo | Hello. I'm Joel. | an English accent → General American (WRONG) | flagged |
| I13 | Jenny  | photo | Hello, I'm Jenny. | a New Zealand accent → RP (WRONG) | flagged |
| I14 | Wallace Harvey 1906–2000 | imagined | Hello, I'm Wallace Harvey, a carpenter, builder, and undertaker, and a local historian here in Whitstable. (10 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | flagged: The spoken dialogue differs from the prompt, stating 'a carpenter, builder and undertaker, and a local historian here in Whitstable' instead of 'builder and undertaker, like my grandfather, and Steward of the Manor of Whitstable.'; The speaker uses a polished Received Pronunciation accent rather than the requested broad Kentish country accent. |
| I15 | Florence Josephine Harvey 1910–1993 | imagined | Hello, I'm Florence Josephine Harvey, here in Whitstable, where women kept shop and house and in wartime did men's work. (15 off) | a plain south-east English accent of Surrey and Kent, not a polished or RP voice → RP (close) | flagged: The spoken dialogue does not match the script specified in the prompt. |
| I16 | Rosemary  | photo | Hello, I'm Rosemary. | an English accent → General American (WRONG) | flagged: Severe resolution drop and visual glitch in the final frame.; The hand wave is awkwardly cropped and slightly distorted near the frame edge. |
| I17 | Thomas Philip Harvey 1882–1925 | imagined | Hello, I'm Thomas Philip Harvey, here in Whitstable, where men work the oyster beds, the harbor, and the boatyards. (13 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | flagged: The spoken dialogue differs significantly from the specified script.; The waving hand shows subtle AI morphing artifacts. |
| I18 | Julia Camburn 1876–? | imagined | Hello, I'm Julia Camborne from Whitstable where most women kept house for the dredgers or went into service. (14 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | flagged: The spoken dialogue does not match the requested script in the prompt.; The voice uses a modern, standard accent rather than a broad Kentish country accent. |
| I19 | Skye  | photo | Hello. I'm Skye, a museum curator. | a Canadian accent → General American (fits) | ok |
| I20 | Carol  | photo | Hello, I'm Carol, a retired esthetician. | a Canadian accent → General American (fits) | ok |
| I21 | Glenn Robert Stevens 1945–2022 | photo | Hello, I'm Glenn Stevens from Windsor. I worked in data center security. (1 off) | a Canadian accent → Canadian (fits) | ok |
| I22 | Alison  | photo | Hello, I'm Allison, a pole walking instructor. | a Canadian accent → General American (fits) | ok |
| I24 | Susan  | photo | Hello, I'm Susan. | a Canadian accent → RP (WRONG) | flagged |
| I25 | Elodie  | photo | Hello, I'm Elidie, and I swim for Manjira. (1 off) | an Australian accent → Australian (fits) | ok |
| I26 | Peigi  | photo | Hello. I'm Peggy. (1 off) | a Canadian accent → RP (WRONG) | flagged: The video abruptly cuts to a cropped, low-resolution static photo at the end (around 00:08). |
| I27 | Zoe  | photo | Hello, I'm Zoe. | a Canadian accent → General American (fits) | ok |
| I32 | Ernest C Holmes  | imagined | Hello. I'm Ernest Holmes, here in Newton Abbot, where many men worked for the Great Western Railway. (13 off) | a broad Devon accent, a rolling West Country burr → RP (WRONG) | flagged: The spoken dialogue differs completely from the requested script.; The speaker's voice lacks the requested broad Devon accent. |
| I33 | Charlotte L M Nathan  | imagined | Hello, I'm Charlotte Nathan, from Tynemouth, where girls went into service, the shops, or the seaside hotels. (13 off) | a broad Devon accent, a rolling West Country burr → English northern (close) | flagged: The spoken dialogue does not match the script provided in the prompt.; The voice lacks the requested broad Devon accent. |
| I39 | Wallace Camburn 1852–1943 | imagined | Good day. I'm Wallace Camburn, a carpenter, then a builder and undertaker here in Whitestable. (11 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | flagged: The spoken dialogue does not match the script provided in the prompt ("a carpenter, then a builder and undertaker here in Whitstable" instead of "My father went to sea; I took up the saw and plane."). |
| I40 | Fanny Kemp 1854–1930 | imagined | Good day, I'm Fanny Kemp from Whitstable, where most women kept house for the dredgers, all went into service. (14 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | flagged: Spoken dialogue differs significantly from the requested script in the prompt. |
| I41 | William Camburn 1807–1890 | imagined | Good day. I'm William Cambon, a mariner here in Whitstable. (10 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | flagged: Dialogue differs from prompt: the character omits the sentence about the Canterbury railway, saying 'here in Whitstable' instead. |
| I42 | Elizabeth Carr 1808–1886 | imagined | Good day, I'm Elizabeth Carr, from Whitstable where most women kept house for the dredgers, or went into service. (11 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | flagged: Spoken dialogue differs significantly from the requested script text.; Voice accent sounds refined rather than broad Kentish dialect. |
| I43 | James Camburn 1778–1844 | imagined | Good day, I'm James Camburn from Whitstable, where men dredged oysters or sailed the hoys to London. (11 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | flagged |
| I44 | Elizabeth Kemp 1781–1856 | imagined | Good day. I'm Elizabeth Kemp from Whitstable, where most women kept house for the dredgers, or went into service. (14 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | flagged: Spoken dialogue does not match the prompt script.; Accent is modern standard British rather than a broad Kentish dialect. |
| I45 | James Camburn 1745–1797 | imagined | Good day. I'm James Camburn, from Blean, where folk work the farms and the Blean Woods above the sea. (12 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | flagged: The spoken dialogue differs completely from the requested script about marrying Elizabeth Kemp. |
| I46 | Elizabeth Kemp 1747–1816 | imagined | Good day, I'm Elizabeth Kemp from Whitstable, where women and children gathered copper stones on the beach. (9 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | flagged: The spoken text does not match the prompt script.; The hand and fingers warp during the waving gesture.; The voice uses a modern standard RP accent rather than a broad Kentish country accent. |
| I47 | Robert Camburn 1692–1780 | imagined | Good day. I'm Robert Camburn, from Whitstable, where men dredged oysters, or sailed the hoys to London. (9 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | flagged: Spoken dialogue differs slightly from the exact scripted prompt. |
| I48 | Ann Baker 1700–1750 | imagined | Good day, I'm Anne Baker from Whitstable where women and children gathered copper stones on the beach. (12 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | flagged: The spoken dialogue differs significantly from the prompt script. |
| I49 | Robert Camburn 1673–1734 | imagined | Good day. I'm Robert Camburn from Harbledown where most folk work the farms and orchards above Canterbury. (11 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | flagged: The spoken dialogue does not match the prompt script.; The accent is standard polished British rather than a broad Kentish country accent. |
| I50 | Mary Davy 1677–1707 | imagined | Good day, I'm Mary Davey from Hobbledown, where most folk work the farms and orchards above Canterbury. (13 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | flagged: The spoken audio does not match the prompt script, delivering a different dialogue line. |
| I51 | Charles Harvey 1843–1917 | imagined | Good day. I'm Charles Harvey, a farm laborer, here in Woman's Wold. (7 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → English south-east (fits) | flagged: The spoken dialogue deviates from the prompt by omitting 'Mother, Ruth and I live at Telegraph Cottages' and adding 'here in Womenswold'. |
| I52 | Fanny Jenner 1846–? | imagined | Good day, I'm Fanny Jenner, a servant from Tunstall here in Barum. (6 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | flagged: Spoken dialogue deviates from the requested script. |
| I53 | Charles Albert Harvey 1878–? | imagined | Hello, I'm Charles Albert Harvey, from Women's Wold, where most men still worked on the farms. (10 off) | a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice → RP (close) | flagged: The spoken dialogue does not match the script in the prompt, stating 'from Womenswold, where most men still worked on the farms' instead of 'They're sinking a coal pit at Snowdown, just across the fields.'; The spoken line uses the past tense ('worked') which is anachronistic for a character speaking in 1908 about his present day. |
| I118 | Charlotte  | photo | Hello. I'm Charlotte. | a New Zealand accent → RP (WRONG) | flagged |
| I125 | Edward Hodges  | photo | Hello, I'm Ed Hodges. (9 off) | a Canadian accent → RP (WRONG) | flagged: Audio cuts off prematurely, omitting the second half of the requested sentence. |
| I136 | Mike  | photo | Hello, I'm Mike. | an English accent → General American (WRONG) | flagged: The person does not wave. |
