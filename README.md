# Packet Panic! • Teacher guide

A classroom word race for phones, Chromebooks and a projector. One teacher hosts. Each student or team uses one browser tab. The host screen shows progress without revealing guesses during play.

## Try it on one Windows computer

1. Extract Packet-Panic.zip. Open the folder containing package.json. You need Node.js 22 or 24. No npm install is needed.
2. Click the File Explorer address bar, type powershell and press Enter.
3. Type node local.js and press Enter. Keep the window open.
4. Open http://127.0.0.1:3000 in Chrome. Choose Host a game. Set one round, 60 seconds and In file order. Create the room.
5. Open the same address in two fresh tabs using Ctrl+T. Avoid duplicating a tab because it can copy the session. Join the code as Byte and Patch.
6. Start from the host tab. Submit Trojan and Virus as Byte, then Trojan horse as Patch. End the round. Expect 200 and 50 points. Choose Show winners.
7. Stop the local server with Ctrl+C. This local demo is only for this computer and loses rooms when stopped. Use Vercel for other devices.

## Publish using the websites

1. Sign into https://github.com/new with your own account. Name the repository packet-panic, choose Private and create an empty repository.
2. Click uploading an existing file. Open the extracted folder. Drag its CONTENTS into GitHub, including both api and public folders. Commit changes. Do not upload just the ZIP. Confirm api/game.js and public/index.html are one folder below the repository root, beside which you should see package.json.
3. Sign into https://console.upstash.com and create a Redis database. Choose a nearby US region. Check the quota and pricing. In the database Connect area select REST. Locate UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. Use the writable token. Keep both values private.
4. At https://vercel.com/new choose your GitHub account, grant access to the repository if prompted, and import packet-panic. Choose Other as the framework preset. Keep the repository root as the root directory. Leave the build command empty and use public for the output directory. The api folder stays at the repository root.
5. Expand Environment Variables. Add UPSTASH_REDIS_REST_URL and paste only its URL as the value. Add UPSTASH_REDIS_REST_TOKEN and paste only its token. Include Production. Never put these secrets in GitHub or HTML. Leave PACKET_LOCAL unset.
6. Click Deploy. Open the production .vercel.app address. Test from a phone on the school network before sharing. If the page asks for a Vercel login, check that you used the production URL and review deployment protection with your school.
7. Repeat the test above across two devices. If Redis fails, verify both values in Project Settings → Environment Variables, save and redeploy from Deployments. A 404 on /api/game usually means the api folder is missing or the root directory is wrong.
8. To roll back a code change, open Deployments and promote the last working production deployment. To shut down access, restrict or remove the deployment and rotate its database token. Replacing questions through the host page needs no redeployment.

## Make a question bank

1. Open public/bank.csv in Excel or Google Sheets. Save a copy. Keep exactly two columns named prompt and answers.
2. Write a category in column A, such as Name a security control. In column B enter Firewall|MFA/Multi-factor authentication|Encryption|Backups. Use a vertical bar between answers and a slash between aliases. Avoid literal slashes in terms. Matching ignores case and extra spaces. Add likely alternate spellings yourself.
3. Use 1–40 rows of questions. Each prompt can have up to 220 characters and 2–100 answers. Each answer allows up to 12 spellings of 60 characters each. Keep each spelling unique within a row.
4. Export as CSV UTF-8 with commas. Do not manually add quotes in spreadsheet cells. The spreadsheet handles commas inside prompts.
5. Choose Host a game and select the CSV. Check the prompt count, set rounds and timer, then create the room. Shuffle samples without replacement. In file order plays from the top. Your selected questions apply only to this room. Keep your CSV to reuse it. The starter bank is public.

## Run a class

- Share the production address and six-digit code. Use nicknames only. For the first run try five 60-second rounds and pairs. Up to 40 player slots are configured. Pilot with a small group before a full class.
- Each player submits one term at a time with Enter or Capture. The server must receive it before time expires. Each distinct accepted answer scores 150 if unique. Otherwise each finder receives 100 divided by the finder count, rounded down. Extra aliases earn nothing. Ties share the win.
- Use the report to discuss missed terms. Ask students to explain why a control works or which threat it mitigates. The bank is finite. Valid ideas outside it earn no credit. Add those ideas for next time. Use this for practice, not graded testing.
- Keep tabs open. Refresh in the same tab to reconnect. A closed host tab may lose control. Late arrivals can join between rounds at zero. Lost player sessions keep their old scores and slots.
- Redis rooms expire three hours after the last change. Visible tabs poll about every 2.2 seconds. At 30 students plus a teacher that is roughly 850 reads per minute before submissions. Monitor Vercel and Upstash usage and close idle rooms. This pilot has no teacher login or abuse protection. Anyone with the link can host. Share only within your class and follow school approval requirements. Never enter student records, real credentials or confidential material.

Original implementation inspired by the public gameplay description at https://jinxed.party/. No external game code or artwork is required.
