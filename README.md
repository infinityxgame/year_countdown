# Year Countdown

A real-time year countdown built with Vue 3, TypeScript and Vite.

## Features

- Animated year display with a vertical transition between the current and next year's final digit.
- Live countdown to the next January 1st: months, days, hours, minutes and seconds.
- Year progress bar updated continuously, calculated using the actual length of the current year (including leap years).
- Animated atmospheric background built entirely with CSS; no stock photography.
- Responsive layout and reduced-motion support.

## Development

Requirements: Node.js 20.19+ or 22.12+, and pnpm 10.28.2 (or Corepack).

```sh
corepack pnpm install
corepack pnpm dev
```

You can also enable pnpm through Corepack once and then use `pnpm` directly:

```sh
corepack enable
pnpm install
pnpm dev
```

## Production build

```sh
pnpm build
pnpm preview
```

## Stack

- Vue 3
- TypeScript
- Vite
- pnpm
- CSS animations
