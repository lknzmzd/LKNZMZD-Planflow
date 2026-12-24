# Release gate
- [ ] CI tests and build pass on the release commit.
- [ ] Verify Cloudflare deployment and installed PWA upgrade/offline reload.
- [ ] Test two accounts: account mismatch must not upload private activities; verify viewer/editor/owner restrictions and revocation.
- [ ] Test recovery from corrupt storage, backup roundtrip, and sync conflicts across devices.
- [ ] Test mobile keyboard, focus, dialogs and screen reader navigation.
- [ ] Confirm remaining feature limitations are documented. Do not tag stable v1.0.0 until verified.
