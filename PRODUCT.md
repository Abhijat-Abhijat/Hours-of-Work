# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Anyone with a wage, anywhere in the world, who wants a quick gut-check on a price before buying: impulse buys and big purchases alike. They are impatient and won't read instructions; the answer has to come from one or two inputs.

## Product Purpose

Hours of Work turns any price into the hours, days or weeks of work it costs the visitor, from their own take-home pay. Success: a first-time visitor gets their answer within seconds, and shares it.

## Positioning

The answer is personal (from the visitor's own pay) and private: the pay is saved in the browser only, there is no account, and a shared link carries the item and price, never the pay, so a friend sees their own hours.

## Operating Context

Used on a phone or laptop right before or while shopping. Launching on Product Hunt as one of ten small projects. Sharing to friends is the main way new visitors arrive.

## Capabilities and Constraints

- Static HTML, CSS and JavaScript; no server, no build step, no dependencies. Maths in `calc.js` with tests in `calc.test.js` (`node --test`).
- Pay period: hour, day, week, month or year; hours a week set by the user (default 40). Days worked a week is optional (default 5). Assumes 52 paid weeks a year.
- Any currency the browser knows. No exchange rates: a shared link in another currency asks for the price in the visitor's currency.
- Monetization: free at launch; ads later once there is traffic. No ad slots in this version.
- Name: "Hours of Work" for now; open to a new name (undecided).

## Brand Commitments

- The user's binding visual reference: a white page, huge wide grotesk display type over a big glassy mint-green 3D render of glass spheres, a light-grey pill nav group, a black pill call to action with an arrow, small sentence-case section labels and large black headlines.
- The user asked for a logo, illustrations, fun touches and good typography.

## Evidence on Hand

None yet: no users, testimonials, press or usage figures. Do not invent any.

## Product Principles

1. One answer in seconds: pay once, then just the price.
2. The visitor's pay never leaves their device.
3. Plain words and real numbers; nothing to sign up for.
4. Worth sharing: the result should be fun to send to a friend.
