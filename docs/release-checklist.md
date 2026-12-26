# Release gate
- [ ] CI tests and build pass on the release commit.
- [ ] Verify Cloudflare deployment and installed PWA upgrade/offline reload.
- [ ] Test two accounts: account mismatch must not upload private activities; verify viewer/editor/owner restrictions and revocation.
- [ ] Test recovery from corrupt storage, backup roundtrip, and sync conflicts across devices.
- [ ] Test mobile keyboard, focus, dialogs and screen reader navigation.
- [ ] Confirm remaining feature limitations are documented. Do not tag stable v1.0.0 until verified.

## Daily workspace checks

- [ ] Use 320 px, 390 px, tablet and desktop layouts in both themes. Confirm that the date is readable and Save remains reachable with a long checklist.
- [ ] Create a weekly review from a day without activities. Complete it and undo. Check the following week and a linked automatic goal in a second tab.
- [ ] Leave an appointment at 09:00 for 45 minutes. Ask for times for two tasks, accept only one, then undo. Confirm the appointment never moved.
- [ ] Try Ctrl+K or ⌘K with a project name. Open and dismiss the selected activity. Test search from the phone menu.
- [ ] Start on the daily timer, pause in Focus timer, reload and resume. Confirm a habit checked on My day appears on the Habits page.
