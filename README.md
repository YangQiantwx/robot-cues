# Robot Cues

A public, interactive companion to a University of Hawaiʻi at Mānoa human–robot interaction study. Thirty-one older adults were randomly assigned to use the iPad alone (15) or with a Booster K1 (16). The site follows the seven-task protocol, illustrates the session record and reports descriptive aggregate outcomes.

Live site: https://robot-cues.pages.dev

## Run locally

Use Node 20.19 or newer. Run `npm ci` and `npm run dev`. `npm run build` writes the static production site to `dist/`. Cloudflare Pages serves that directory with no database or server functions.

## Content and evidence

- `src/content.js` defines the seven protocol entries and the two descriptive figure panels. Counts are pooled eligible responses within each row. The eight rows in `public/outcomes.csv` cover all seven tasks, with drawing split into its path and cube stages. Participant counts and response opportunity counts are different units.
- `public/tasks/` contains browser adaptations of the field iPad tasks. They open directly at a formal trial and simulate staff, camera and robot actions. The picture-memory and delayed-recognition tasks share the three selected targets. Input stays in browser memory unless the visitor downloads it.
- `src/studio.js` runs an illustrated direction-matching trial on a local browser clock. Events, motion acknowledgement and poses in this view are synthetic. The first tap in the five-second response window determines its outcome. Waiting for the window to close is itself an observable response.
- The field package illustration follows the native iPad v4 storage contract. The example JSON is a simplified teaching format. The website includes no field session files, individual scores or participant media. The aggregate figures describe this sample and no diagnostic cutoff is used.
- Public visual materials include a K1 product image and task stimuli reused from the project. The joint hierarchy and simplified mesh in `public/assets/booster-k1.glb` derive from Booster Robotics’ K1 22-DoF URDF and STL assets. Their BSD 3-Clause notice is in `public/assets/booster-license.txt`. Source: https://github.com/BoosterRobotics/booster_assets

