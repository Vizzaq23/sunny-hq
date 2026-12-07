# Sunny HQ

Sunny is a Windows desktop workspace for running projects with a crew of 15 specialist agents aboard the Thousand Sunny. Pick a project, talk to Luffy, and follow each assignment from the deck.

## Use Sunny

1. Open **Sunny HQ** from the Start menu or desktop shortcut. Select your project on the deck.
2. Choose **Talk to Luffy**. Ask the crew for advice, or start a build-and-test job to review proposed files and approve its test command.
3. Look under the ship for **Needs you**, active jobs, and work ready for review. Open a job for its technical details.
4. Open a crewmate’s profile for their instructions, work method, and memories. A council’s **Crew work log** shows what each specialist returned and which source they used.

Robin can work with selected Obsidian passages. Morgans collects news in a private briefing. Local inference uses Ollama with an installed model. Connected work uses the desktop provider configured in Settings. [Crew instructions](docs/crew-instructions/README.md) · [Local pipeline](docs/guides/local-pipeline.md) · [Morgans](docs/guides/morgans-news-desk.md)

## Run from source

On Windows x64 with Node 24.18.0 and npm installed, run these commands from the repository root.

```sh
npm ci
npm run build
npm run desktop
```

Run `npm test` for the test suite or `npm run validate:windows` for the Windows build and desktop checks. To create the Windows installer, run `npm run dist`. The app stores its profile under `%LOCALAPPDATA%\Sunny HQ`. Use **Quit** in the tray before backing up or replacing a running install.

## Repository

| Directory | Contents |
| --- | --- |
| [desktop](desktop/) | Electron host, agent coordination, storage, and provider connections |
| [src](src/) | React dashboard, ship, crew profiles, and job views |
| [public](public/) | Art, fonts, and their provenance |
| [scripts](scripts/) and [tests](tests/) | Developer tools, evaluations, fixtures, and regression tests |
| [docs](docs/README.md) | User guides, engineering decisions, validation evidence, and project history |

[Artwork credits](public/assets/ARTWORK.md) · [Project architecture](docs/foundation-design.md) · [Contributor instructions](AGENTS.md)
