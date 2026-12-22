---
sidebar_position: 5
title: Price alerts
---

# Price alerts

Price alerts tell you when an outcome's price crosses a level you pick. They need no key.

## Create an alert

1. Open a market and click its **Alert** button.
2. Choose a direction: **Above** or **Below**.
3. Enter the price in cents.
4. Click **Save alert**.

![Alert popover on a market with direction Above or Below, a price in cents and a Save alert button](/img/screenshots/alert-dialog.png)

## Manage alerts

`/alerts` lists every alert. Filter by **All**, **Armed** or **Fired**. A fired alert has
**Re-arm** (watch for the price again) and **Delete**.

![Alerts page with a filter, notification status and a list of armed and fired alerts](/img/screenshots/alerts.png)

## What to know

- Alerts are stored only in your browser (local storage). They are not sent to the server and do
  not follow you to another browser.
- Prices are checked every 15 seconds, and only while a tab of the app is open and visible. A
  closed app or a hidden tab checks nothing.
- To get a browser notification when an alert fires, click **Enable notifications** on `/alerts`
  and allow it in your browser. Without permission the alert still shows as fired in the list.
