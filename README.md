# Local AI Desktop Agent

## Troubleshooting on Windows

- **429 while recording** means the API reported a quota, spending or rate limit. Check the [API billing](https://platform.openai.com/settings/organization/billing/overview) and [usage](https://platform.openai.com/usage) for the project that owns the key. A ChatGPT subscription does not provide API credits. If it is a rate limit, wait before retrying. See the [API error guide](https://developers.openai.com/api/docs/guides/error-codes).
- **Voice without the microphone button** Click the task box and press **Windows + H** for Windows voice typing, if enabled on your PC. The popup microphone uses the OpenAI transcription API. The assistant still needs API access to run a task.
- **Python 3.12 not found** Freefall setup requires Python 3.12 or 3.13 with the Python launcher. Install one from [Python for Windows](https://www.python.org/downloads/windows/), then select **Set up Freefall** again. Select **Local** to use the popup without Python.
- After updating, extract the whole ZIP into a new folder and launch its `popup/start.cmd`. An already running popup will keep using the old code until you quit it from the tray.

## Start on Windows

1. Extract the entire ZIP to a folder. Open `popup` and double-click `start.cmd`.
2. The first launch builds the Windows component and downloads Electron. Keep the terminal open until the popup appears. Node.js 22.12 or newer and an internet connection are required.
3. Open Settings in the popup, enter your OpenAI API key and close Settings with **Done**. API billing is separate from a ChatGPT subscription.
4. Local mode is selected initially. For a desktop task, enable **Allow screen images for this task**, type a request, then select **Run task**. Review each action before approving it. The microphone transcribes a short recording using the API.
5. While the app is running, hold Alt and press D then A within 1.5 seconds to show or hide it. Ctrl+Shift+Space and the tray menu are alternatives.

If the popup reports HTTP 429, check the API project's billing and usage limits. A 429 can also mean requests are arriving too quickly. If the launcher fails, keep its terminal open and copy the error text without your API key. Do not share your key in chat.

The optional Freefall engine needs Python 3.12 and its launcher. See the setup steps below. The local popup does not need Python.

A small Windows desktop and coding assistant built with Node.js and the OpenAI Responses API. It proposes one action at a time and asks before sharing files or screenshots, writing files, clicking, or typing.

## Desktop popup

The popup uses a compact layout and light/dark palettes inspired by Freefall. Its Settings panel includes the API key, appearance, voice options and Freefall setup. The engine selector switches between Freefall and the local popup controller. The local controller shows completed actions under Now.

### Bundled Freefall engine

The complete supplied Freefall source is in `vendor/freefall`, including its MIT license. The popup can launch the bundled Python engine. Freefall runs in a separate interactive console for its live-mode confirmation and progress. Select **Local** to use the popup controller.

1. Install Python 3.12 with the Python launcher from [Python.org](https://www.python.org/downloads/release/python-31210/) if it is not already installed.
2. Start `popup/start.cmd`. In the popup, select **Set up Freefall** and wait for the separate setup window to finish installing packages.
3. Enter your OpenAI API key and model, enable **Allow screen images for this task**, and enter or record a task.
4. Select **Run task**. In the Freefall console, type `live` when asked to confirm. Press Esc twice in that console to stop Freefall.

Freefall setup requires internet access and downloads Python dependencies. The popup's recorded voice is transcribed before the task is sent. This integration does not stream live speech to Freefall. The upstream Windows engine is a preview and has not been tested end to end here.

### Original popup engine

For a floating window with a microphone button, open the `popup` folder and double-click `start.cmd`. The first launch builds a small Windows desktop component with the .NET Framework compiler and installs Electron. It needs an internet connection and Node.js with npm. It may take several minutes. This is a source distribution, not a prebuilt installer. Visual Studio is not required.

Enter your OpenAI API key in the popup. Select **Record voice** to dictate a task. Enable **Run after transcription** if you want the task to start after recording. To allow screen-based actions, select **Allow screen images for this task**. Review and approve each proposed action in the popup. Select **Stop** to interrupt the task.

Voice recordings and approved screen images are sent to OpenAI. API usage may incur charges. The key is held in the running popup and is not saved by the app. Windows may ask for microphone permission. The popup does not require the PowerShell scripts used by the older terminal mode.

The popup uses the primary display. Hold Alt, press D, then press A within 1.5 seconds to show or hide it while it is running. The shortcut temporarily takes over Alt+D and Alt+A. If those keys are already in use, Ctrl+Shift+Space or the tray icon can also toggle the window. Closing the window hides it; use the tray menu to quit.

The desktop component uses Windows and .NET Framework, without RobotJS or a C++ build. If installation fails, see the terminal message from `start.cmd`. This popup is a basic prototype and has not been tested with a live API key or microphone on every Windows setup.

## Terminal mode requirements

- Node.js 22.12 or newer
- Windows with PowerShell for desktop actions
- An OpenAI API key and access to a model supporting Responses API structured outputs. Screen analysis also needs image input.
- API requests may incur charges. ChatGPT subscriptions and API billing are separate.

## Run

Open PowerShell in this folder. Set the model to one available in your API account and enter your API key when prompted.

~~~powershell
$env:OPENAI_API_KEY = Read-Host "OpenAI API key"
$env:OPENAI_MODEL = Read-Host "API model ID"
node agent.mjs --desktop
~~~

## Voice on Windows

For push-to-talk, run:

~~~powershell
node agent.mjs --desktop --voice
~~~

At `Task>`, press Enter, speak one task, then review the transcript. Approvals use the keyboard. The final response is read aloud using the Windows voice.

For hands-free listening, run:

~~~powershell
node agent.mjs --desktop --hands-free
~~~

Speak a task when the terminal says it is listening. When asked to approve an action, say “confirm action” to approve. Any other response declines. Review the terminal for proposed changes. Say “quit agent” or press Ctrl+C to stop. Hands-free mode listens repeatedly until stopped. Use it only in a quiet, private place.

Voice uses the installed Windows desktop speech recognizer and synthesizer. Available languages depend on the recognizers installed on your computer. List them with:

~~~powershell
powershell -NoProfile -File .\speech.ps1 -Mode list
~~~

To choose an available recognizer culture, set `AGENT_SPEECH_CULTURE` before starting, for example:

~~~powershell
$env:AGENT_SPEECH_CULTURE = "en-US"
~~~

Use a culture from the list. Hindi recognition may be unavailable. If speech fails, use typed input. The microphone is used during listening, and the recognized text is sent to the API when you approve the task.

If Windows reports that running scripts is disabled, desktop and built-in voice actions cannot run in this setup. Ask your administrator about an approved option. You can still use coding mode with `node agent.mjs` and enter tasks by typing. Windows voice typing can also enter text at the Task prompt when available.

For coding only, omit `--desktop`. The default workspace is a folder named `workspace` beside the agent. To use another folder, pass `--workspace` with its path. Use a dedicated folder containing only material you intend to share with the API.

Try a task such as “Create a JavaScript calculator in calculator.mjs.” Review the proposed file and answer y to approve each write. The agent cannot run generated code or shell commands. Run and review code yourself before using it.

For desktop tasks, try “Describe the current screen” and approve the screenshot only if it contains nothing private. The agent can click and scroll on the primary screen, press basic navigation keys, and type up to 1,000 printable ASCII characters into the focused field. Clicks and Enter can trigger consequential actions, so check the location and current window before approving. Display scaling and multi-monitor setups can affect coordinates.

## Feedback memory

Use `/remember` to save task keywords and a correction or preference. On later tasks, the agent retrieves up to five entries with matching words. Use `/memory` to view them and `/quit` to exit. The local `.agent-memory.json` file can be edited or removed manually. Relevant entries are sent to the API when you approve a task.

The agent retrains a small local Naive Bayes classifier from your task/correction examples when selecting feedback. Reuse the same correction text across similar tasks to teach a class. This does not modify the language model's weights or guarantee improvement. Fine-tuning the language model would require a supported model, curated examples, evaluation and a separate training process.

## Tests

~~~powershell
node --test
~~~

The tests cover path handling, feedback ranking and API text extraction. They do not call the API or control the desktop. Live API and desktop behavior require your own setup and a manual check.

## Files and privacy

- `agent.mjs` implements the interactive loop and API requests.
- `core.mjs` contains workspace paths, memory ranking and response parsing.
- `desktop.ps1` handles the optional Windows screen, click and typing actions.
- `speech.ps1` provides optional Windows voice input and output.
- `test/` contains offline tests.

Screenshots and approved file contents go to the OpenAI API for the next decision. Review the task, feedback and files before approving. The API key stays in the environment and is never written to the project by the agent. Do not commit keys, private files or screenshots. Stop the process with Ctrl+C if needed.

## हिंदी में

यह एजेंट आपकी अनुमति से कोड लिख सकता है और Windows की मुख्य स्क्रीन पर क्लिक या टाइप कर सकता है। हर संवेदनशील कदम से पहले आपकी मंजूरी माँगी जाती है। `/remember` से अपनी पसंद या सुधार सहेजें। यह याद रखकर अगले काम में मदद करता है। मॉडल की ट्रेनिंग अपने आप नहीं बदलती।
