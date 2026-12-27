# WhyBiology website

NEET Biology, with the why. Static site: home page (`index.html`) and the 3D Skeleton Board (`skeleton.html`).

- Hosted on Netlify; every push to `main` goes live automatically.
- `brain.html` + `brain.json` is the 3D Brain Board (built from Z-Anatomy NervousSystem + VisceralSystem FBX by /home/claude/skel/bexport.mjs; infundibulum split from the hypothalamus mesh, hypothalamic sulcus traced along the thalamus). Same CC BY-SA 4.0 license.
- `skeleton.json` is the 3D skeleton (glTF), derived from [Z-Anatomy](https://github.com/LluisV/Z-Anatomy) / BodyParts3D, licensed CC BY-SA 4.0. Changes to the model are shared under the same license.
- `brawl/` is Bio Brawl, the 3D biology fighting game (installable, works offline after the first visit). Its files are generated; change the game's own source, not this folder. Questions are in `brawl/js/questions.js`.
- `netlify/functions/room.mjs` serves `/api/room`: it introduces two players who share a five-letter code, then their browsers talk directly. Rooms are deleted within about ten minutes.
