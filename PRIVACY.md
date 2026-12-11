# Privacy policy – Lights with Kaas (browser extension)

*Nederlandse versie: [PRIVACY.nl.md](PRIVACY.nl.md). Last updated: 11 December 2026.*

Lights with Kaas is a browser extension that shows your Philips Hue lights in the browser's side panel and lets you switch, dim and group them. It
talks to the Hue Bridge on **your own network**. This policy explains what data the extension handles and where it goes.

**In short:** the developer receives no data from you. There are no accounts, no analytics, no tracking and no advertising. The extension talks to
your own bridge, and only when you click Search does it ask Signify's search service which bridge is on your network.

## What the extension reads from your bridge

While the side panel is open, the extension reads from your Hue Bridge, over your local network:

- your lights and rooms: their names, whether they are on, their brightness, and whether the bridge can reach them;
- changes to these, through the bridge's event stream, so that the panel stays up to date.

It sends commands to the bridge only when you use a switch, a slider or a room switch: switching a light or a room on or off, or setting a brightness.
This data goes straight from your browser to your bridge and is not sent anywhere else. The developer never sees it.

## Pairing and finding your bridge

- **Search.** When you click **Search**, the extension asks Signify's discovery service (`https://discovery.meethue.com`) which bridge is on your network.
  Like any web request, this tells Signify your public IP address, and Signify answers with the local address of your bridge. What Signify does with
  that is governed by Signify's own privacy notice, which you can find on its website. You can skip this step by entering the address yourself.
- **Pair.** When you click **Pair**, the extension asks your bridge for an application key, after you press the button on the bridge. The key is created on your own
  bridge and sent only to that bridge.

## What the extension stores

| Data | Where | Why |
|---|---|---|
| The address of your bridge and your application key | `storage.local` (this device only) | To reach your bridge. They are never synced and only ever sent to your bridge. |
| The order of the rooms, the rooms you hid, and the interface language | `storage.local` (this device only) | To remember your choices. |

Nothing is stored in the cloud, and the extension does not use `storage.sync`.

## Permissions

| Permission | Why |
|---|---|
| `sidePanel` | To show the lights in the browser's side panel. |
| `storage` | The settings above, on this device. |
| `https://discovery.meethue.com/*` | The search for your bridge, only when you click Search. |
| Access to the address of your bridge (asked when you save the settings or pair) | To read and control your lights. The browser asks you for it, for that one address only. |

## What the extension does not do

- It does not collect analytics, usage statistics or crash reports.
- It does not sell or share data, and it does not use data for advertising.
- It does not read web pages, tabs, your browsing history or cookies.
- It does not load or run code from the internet; all code is in the package.

## Your control

You can change the address and the key in the settings at any time. Removing the extension deletes everything it stored. The application key is created
on your bridge, so removing the extension does not remove it there; see Signify's documentation for how to delete it from the bridge.

## Changes and contact

If this policy changes, the new version is published at the same address with an updated date. Questions or requests: open an issue at
<https://github.com/GitClientMx/hue-lights-plugin/issues>.

This extension is not made by, affiliated with or endorsed by Signify. Philips Hue is a trademark of Signify Holding.
