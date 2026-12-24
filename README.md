# Packet Panic! • Teacher guide

A classroom word race for phones, Chromebooks and a projector. One teacher hosts. Each student or team uses one browser tab. The host screen shows progress without revealing guesses during play.

## Teacher sign-in

1. In Vercel open the Packet Panic project, Settings, Environment Variables, then Add Environment Variable.
2. Name the variable TEACHER_PIN. Set the value to 8–32 random digits. Use a unique code, select Production, mark it sensitive and save. Keep the existing Redis credentials in place.
3. Open Deployments. Use the latest production deployment’s menu to redeploy if you changed the PIN after the build began.
4. Stop projecting, open Host a game and enter the PIN. Share only the six-digit room code or QR with students. Hosting is disabled while the PIN is missing. Sign-in lasts eight hours in this tab. Choose Sign out on the dashboard when finished. Never duplicate the teacher tab for students.
5. Everyone using the teacher PIN shares the same library and reports. Changing the PIN and redeploying invalidates old dashboard credentials. Existing room sessions remain usable until they expire.

## Phase 2H • Rapid Fire library

1. Sign in as the teacher and open Match → Choose a bank → Rapid Fire. Choose the full set or one of three 10-question sections. Selecting a built-in resets the timer to 30 seconds and selects 10 rounds. Choose 30 rounds for a full set, or change the time after selection.
2. Choose Preview prompts & answers to inspect the bank, then Create room. A full bank with Shuffle and 10 rounds draws ten prompts from the entire set. In file order plays the first ten.
3. Under Banks, search by title, topic or prompt. Play loads the match setup, Copy opens an editable draft, and CSV downloads the entire bank. Download selected CSV under Match exports the selected section.
4. To build a mixed review, check one to four sections across banks and choose Edit selected mix. Name your copy and save it. A saved bank uses your private library. To store teacher-approved terms, play a saved copy with review and saving enabled.
5. Built-ins are read-only. Their contents ship with the public source code. Use these open-ended prompts as practice and allow teacher review for reasonable synonyms outside the lists. These are original classroom review prompts, independent of exam providers and competitions.

| Bank | First 10 | Second 10 | Last 10 |
|---|---|---|---|
| Networking Fundamentals | Connections & layouts | Everyday networking | Gear & troubleshooting |
| OSI Model | Layer jobs | Protocols & ports | Connected devices |
| Cybersecurity Fundamentals | Threats & scams | Personal protection | Security habits |
| CompTIA Security+ | Risks & safeguards | Identity & data | Response & recovery |
| CompTIA Network+ | Infrastructure | Troubleshooting | Services & operations |
| CompTIA A+ | Devices & support | Repair & maintenance | User support |
| CompTIA Linux+ | Terminal basics | Systems & services | Administration |
| Windows Administration | Desktop tools | Administration | Troubleshooting |
| CyberPatriot | Team readiness | System checks | Defensive review |
| National Cyber League | Evidence & clues | Files & messages | Analysis & teamwork |
| AP Cybersecurity | Assets & privacy | Trust & access | Impact & response |
| Family Geography | U.S. Road Trip | Passport Rush | Planet Explorer |
| Computer Hardware | Inside the PC | Components & upgrades | Builds & diagnostics |

For family game night, choose **Family Geography** under Match. Select a 10-question section or shuffle the 30 prompts. The [standalone CSV](Packet-Panic-Family-Geography.csv) is available for custom games. Some open categories allow more valid answers than the lists can hold. Enable teacher review to credit extra answers.

Run `node check-banks.js` in a local checkout to check CSV round trips, accepted spellings, aliases and scores for every built-in round.

## Matrix Takeover • Victory animation

Sign in as a teacher and choose **Match → Preview Victory Animation**. The eight-second preview requires no room or players. Fullscreen, Sound, Replay and Skip are local controls. The preview holds the final frame until you close it. To hear the automatic celebration, enable Effects on your device before the breach.

When the scored firewall reaches zero, the server schedules a shared start for the class. Devices that receive the event late catch up to the current frame. Network and browser delays can affect timing. The celebration returns to results automatically and plays only once per breach per tab. **Replay victory** on the review or final screen plays it again on that device. Reduced motion settings soften the animation.

## Phase 2K • Classroom competition

In **02 • Rules**, select a competition. Classic stays selected by default. You can add any of the three bonus rules independently. Competition formats use individual devices and disable the team selector. Classic supports teams, including all three bonus rules.

| Competition | How to play |
| --- | --- |
| Tournament | Play 2, 3 or 5 games in the same room. Each game repeats your selected rounds in order. Review shows game points and the running championship total. Highest total wins. |
| Head-to-head | Exactly two players race for up to 15 seconds per prompt. Use one prompt for a quick duel. |
| King of the Hill | The sole leader by captures gets 10 extra points per full second held during each round. Ties and pauses stop accrual. Review decisions do not change time already held. |
| Elimination | Everyone tied for lowest round gain becomes a spectator unless everyone ties. The last survivor wins, or the top scoring survivors share the win when prompts run out. |
| Breach the Firewall | The entire room attacks a shared wall with 10,000 HP. Each credited answer deals your selected damage and unique finds deal 50% more. Optional repairs restore half a hit per rejected guess. Health is provisional until scoring because shared answers and teacher decisions can change it. Finish a round at zero HP to win. |

For a first cooperative game try five prompts with 100 damage per capture in class or 500 at home. Increase damage for smaller groups. Damage carries across rounds. Restart and skip discard the current attempt. End the round early if you want to lock in a breach before time expires. Arcade points and power-ups affect individual scores separately from wall damage.

- **Streaks** give 75 extra points every three consecutive captures within a round. Rejections break the chain. Teams use the highest individual streak bonus.
- **Hidden bounty** awards 200 extra points once per player or team that found the secret answer. Review reveals the term.
- **Mystery rounds** draw a different surprise each round. Double points doubles the round score before Redundancy and penalties. Triple bounty gives a 600-point target. Speed burst halves the timer with an eight-second minimum. Chain reaction gives 150 points per three captures. These rules replace the corresponding normal bonuses for that round. Restart keeps the same surprise and target.

Tournament, duel and elimination rosters close at the first start. The host can pause, review challenges and export the session as usual. Run `node check-competition.js` alongside `node check.js` and `node check-banks.js` to test locally.

## Phase 2J • Grading and challenges

Choose **Spelling tolerance** before hosting. Exact answers and saved aliases always take priority.

- **Strict** accepts only those spellings. Case and extra spaces are ignored.
- **Standard** (default) credits unambiguous curated synonyms and common plurals. A unique first word such as Rocky or a one-edit typo such as Firewal gets a private suggestion. Students tap Capture or keep the original. Suggestions alone do not cost points.
- **Forgiving** also suggests corrections up to two edits away when both terms have at least seven characters. Fuzzy matching skips numeric guesses and guesses shorter than four characters.

Under **Unmatched answers**, choose **Bank only**, **Student challenges only**, or automatic **Teacher review before scoring**. In challenge mode, students open **Challenge a rejected answer** and tap a term before the clock expires. Only challenged terms go to review. Limits are eight per player and 80 distinct terms per round. Review suggestions use Forgiving matching even in Strict games. You decide whether to accept each one. An approved challenge removes the rejection penalty and counts the answer once. It does not restore a broken streak.

Open the private session report for **Answer bank improvements**. It lists up to 30 terms rejected for two or more players per round, with suggested matches where available. The results CSV includes this table. Recommendations never edit a bank automatically. Use the saved bank editor for permanent changes or enable saving teacher approvals on a saved bank.

## Run a class

- **Match** starts in Classic. Try 10 shuffled prompts at 30 seconds with individual play. For groups, choose two to six teams. A team scores each term once. Teams count as one finder.
- **Banks** lets you write a new bank, edit or delete one, download CSVs or combine several banks into a new copy. Select Use to load a bank. To save an upload, open Match → Upload a CSV → choose file → Edit or save → supply title and subject → Save bank. Use unique prompts. The shared library has a 1.8 MB limit.
- **Review** holds up to eight unmatched terms per player and 80 per round. Pause screen sharing before opening the list. Skip, match an alias, or accept a new answer. Accepted terms are shown to everyone. For saved banks the save approvals option is checked by default. Uncheck it for one-off changes. Never approve personal information.
- **Host controls** let you lock joining, end a round early, pause, resume, restart or skip. Pause before removing a player mid-round or changing scores. Removing a player discards their active answers. Lock to prevent rejoining. Restart clears the attempt. Skip scores nothing. Use negative adjustments to subtract points.
- **Reports** are available after scoring. Stop projecting before opening them. Export before leaving or creating another room. CSV sections cover individual performance, standings, question analysis and per-player rounds. Distinct rejected terms count once per round per student. Accepted synonyms collapse to one credited answer. Unique in team mode means only one team had that term. Team points belong to the team.
- **History** stores the latest 50 class summaries when you choose Show winners. No player names or submitted guesses are in history. The room retains session details for three hours after the last change. Sign out and close teacher tabs after use. Use nicknames only. Monitor Redis usage and follow school data rules.
- **New room** reuses the played prompts in their original play order, including approved answers. Scores and players reset. Students need the new code.

## Arcade rules

Expand Classic scoring & arcade options to customize a game. Timers allow 10–300 seconds. Solo finds default to 150, shared finds split 100 with rounding down. Optional rarity boosts apply before power-ups. One finder earns Legendary ×2, two to three Epic ×1.75, four to five Rare ×1.5, six to nine Uncommon ×1.25 and ten or more Common ×1. Classic shows the tiers without those bonuses.

| Round | Effect |
|---|---|
| Overclock | Double round points |
| Sudden Death | 15 seconds |
| Zero Day | Only unique finds score |
| Network Storm | Add 10 more points per successive distinct find |
| Blackout | Hide live counts from students. Avoid projecting the host counts. |
| Final Boss | Triple points in the last round |
| Random | Draw one of the first five each round. Final Boss can override the last draw. |

Enable powers individually. After two accepted finds a player can pick one enabled active power. Firewall protects one shared answer, Overclock doubles hits made in five seconds, Packet Sniffer gives a first letter and length, and Zero Day doubles one solo find. Redundancy automatically awards 50 for five consecutive accepted answers. Matching team bonuses apply once. Round multipliers apply to answer points before streak bonuses and deductions. A rejected term can cost points if configured, including when its review queue is full.

## Try it on one Windows computer

1. Extract Packet-Panic.zip. Open the folder containing package.json. You need Node.js 22 or 24. No npm install is needed.
2. Click the File Explorer address bar, type powershell and press Enter.
3. For a disposable local test only, type $env:TEACHER_PIN='12345678' and press Enter. Type node local.js and press Enter. Keep the window open.
4. Open http://127.0.0.1:3000 in Chrome. Choose Host a game and enter the disposable test PIN. Set one round, 60 seconds and In file order. Create the room.
5. Open the same address in two fresh tabs using Ctrl+T. Avoid duplicating a tab because it can copy the session. Join the code as Byte and Patch.
6. Start from the host tab. Submit Trojan and Virus as Byte, then Trojan horse as Patch. End the round. Expect 200 and 50 points. Choose Show winners.
7. Stop the local server with Ctrl+C. This local demo is only for this computer and loses rooms when stopped. Use Vercel for other devices.

## Publish using the websites

1. Sign into https://github.com/new with your own account. Name the repository packet-panic, choose Private and create an empty repository.
2. Click uploading an existing file. Open the extracted folder. Drag its CONTENTS into GitHub, including both api and public folders. Commit changes. Do not upload just the ZIP. Confirm api/game.js and public/index.html are one folder below the repository root, beside which you should see package.json.
3. Sign into https://console.upstash.com and create a Redis database. Choose a nearby US region. Check the quota and pricing. In the database Connect area select REST. Locate UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. Use the writable token. Keep both values private.
4. At https://vercel.com/new choose your GitHub account, grant access to the repository if prompted, and import packet-panic. Choose Other as the framework preset. Keep the repository root as the root directory. Leave the build command empty and use public for the output directory. The api folder stays at the repository root.
5. Expand Environment Variables. Add UPSTASH_REDIS_REST_URL and paste only its URL as the value. Add UPSTASH_REDIS_REST_TOKEN and paste only its token. Include Production. Never put these secrets in GitHub or HTML. Leave PACKET_LOCAL unset. Configure TEACHER_PIN as described above.
6. Click Deploy. Open the production .vercel.app address. Test from a phone on the school network before sharing. If the page asks for a Vercel login, check that you used the production URL and review deployment protection with your school.
7. Repeat the test above across two devices. If Redis fails, verify both values in Project Settings → Environment Variables, save and redeploy from Deployments. A 404 on /api/game usually means the api folder is missing or the root directory is wrong.
8. To roll back a code change, open Deployments and promote the last working production deployment. To shut down access, restrict or remove the deployment and rotate its database token. Replacing questions through the host page needs no redeployment.

## Make a question bank

1. Open public/bank.csv in Excel or Google Sheets. Save a copy. Keep exactly two columns named prompt and answers.
2. Write a category in column A, such as Name a security control. In column B enter Firewall|MFA/Multi-factor authentication|Encryption|Backups. Use a vertical bar between answers and a slash between aliases. Avoid literal slashes in terms. Matching ignores case and extra spaces. Add likely alternate spellings yourself.
3. Use 1–40 rows of questions. Each prompt can have up to 220 characters and 2–100 answers. Each answer allows up to 12 spellings of 60 characters each. Keep each spelling unique within a row.
4. Export as CSV UTF-8 with commas. Do not manually add quotes in spreadsheet cells. The spreadsheet handles commas inside prompts.
5. Choose Host a game and select the CSV. Check the prompt count, set rounds and timer, then create the room. Shuffle samples without replacement. In file order plays from the top. Your selected questions apply only to this room. Keep your CSV to reuse it. The starter bank is public.


Run node check.js for local API regression tests. These tests use the in-memory store.
