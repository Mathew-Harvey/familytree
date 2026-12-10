# Family photos

The family's own photos, sent by Mat on 10 December 2026 so that each person could have a short clip made from a photo of them (`scripts/make-photo-clips.mjs`). Mat said they may be kept in this repository, which is public. The Pages workflow (`.github/workflows/pages.yml`) leaves this folder out of the website, and the site shows only the clips made from them. That holds only while Settings → Pages → Source is **GitHub Actions**: set to deploy from a branch, GitHub's own build publishes the whole branch, this folder included, at addresses nothing on the site links to.

- `originals/`: the photos as sent, named by record id (`I20.png` is @I20@ in `data/tree-public.ged`). `-crop` is a head-and-shoulders crop cut from the group photo. Living people are named here, as everywhere in the repository, by record id or given name only.
- `clip-input/`: the picture each clip is made from (`MIKE.png` is @I136@).
- `photo-clips.json`: for each clip, the photo, the words, the accent the family gave, and notes on what is in the photo.

Please do not use these photos for anything else.
