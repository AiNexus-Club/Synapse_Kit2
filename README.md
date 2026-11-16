# Campus Helpdesk Triage

The desk gets room numbers, screenshots and questions in the same thread. I put the text messages in one inbox so whoever is on duty can read them and make a task to follow up.

From this folder run:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/. The sample messages load from `data/messages.json`. Use **Paste message** to bring in a new one, and **Make task** to send it to the task queue. Messages you paste and tasks you make stay in this browser.

There are some odd results I still need to look at. See [DEVLOG.md](DEVLOG.md).
