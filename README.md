# Robot Cues

All 31 older adults completed our randomized field study. Direction accuracy reached **82.5% with K1** and **72.0% with the iPad alone**. The biggest difference in this task was knowing when to wait.

[Try the seven tasks](https://robot-cues.pages.dev/#protocol) · [Compare responses](https://robot-cues.pages.dev/#findings) · [Study data](https://robot-cues.pages.dev/outcomes.csv) · [iPad app · private](https://github.com/YangQiantwx/moca-robot-ipad)

[![Booster K1 and the picture memory task](public/assets/study-preview.jpg)](https://robot-cues.pages.dev/)

<details>
<summary>Run locally and inspect the study measures</summary>

## Run locally

Use Node 20.19 or newer. Run `npm ci` and `npm run dev`. Run `node --test` to check how the outcomes table reads the CSV. `npm run build` writes the static production site to `dist/`. Cloudflare Pages serves that directory with no database or server functions.

## Content and evidence

- At two sites, 15 older adults used the iPad alone and 16 used it with a Booster K1. The robot gave arm cues in two tasks. Correct waits accounted for 27/45 and 39/48 of the trials that required waiting, respectively.
- `src/content.js` defines the seven protocol entries and the two descriptive figure panels. Counts are pooled eligible responses within each row. The eight rows in `public/outcomes.csv` cover all seven tasks, with drawing split into its path and cube stages. Participant counts and response opportunity counts are different units.
- `public/tasks/` contains browser adaptations of the field iPad tasks. They open directly at a formal trial and simulate staff, camera and robot actions. The picture-memory and delayed-recognition tasks share the three selected targets. Input stays in browser memory unless the visitor downloads it.
- The browser loads one size of the short robot animation into local memory for playback. To update it, copy both `k1.mp4` and `k1-small.mp4` from [the portfolio assets](https://github.com/YangQiantwx/YangQiantwx.github.io/tree/main/docs/assets) into `public/assets/`. Both versions have 180 frames at 30 fps.
- The demo loads the original iPad MP3 prompts on demand. Direction matching uses the complete sentence for the selected delivery mode. The response window opens after playback. Picture memory plays four names in sequence with a 700 ms pause after each. If audio fails, the picture-memory demo briefly shows the names, then hides them before revealing the pictures. The demo logs that fallback separately.
- `src/studio.js` runs an illustrated direction-matching trial on a local browser clock. Events, motion acknowledgement and poses in this view are synthetic. The first tap in the five-second response window determines its outcome. Waiting for the window to close is itself an observable response.
- The field package illustration follows the native iPad v4 storage contract. The example JSON is a simplified teaching format. The website includes no field session files, individual scores or participant media. The aggregate figures describe this sample and no diagnostic cutoff is used.
- Public visual materials include a K1 product image, [a rendered motion sequence](https://github.com/YangQiantwx/YangQiantwx.github.io/blob/main/scripts/robot.py) and task stimuli reused from the project. The joint hierarchy and simplified mesh in `public/assets/booster-k1.glb` derive from Booster Robotics’ K1 22-DoF URDF and STL assets. Their BSD 3-Clause notice is in `public/assets/booster-license.txt`. See [Booster Robotics assets](https://github.com/BoosterRobotics/booster_assets).

</details>
