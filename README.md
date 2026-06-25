# JioMart Kaily Custom UI Test App

React + Vite shell for hosting a premium JioMart-branded Kaily chat assistant.

The real product workflow runs in Kaily. Product list and product detail HTML should be returned by the Kaily workflow through `_agent_custom_components`; this repo hosts the chat experience and safely renders those custom components when the SDK returns them.

The category-first + horizontal PLP Function Node source lives at:

```text
kaily-functions/jiomartCategoryHorizontalPlp.js
```

Paste or sync that function into the Kaily workflow node that returns custom UI.

## Environment

Create `.env.local` from the example and set your CAT token:

```bash
cp .env.example .env.local
```

```bash
VITE_KAILY_TOKEN=your_kaily_cat_token_here
VITE_KAILY_ENVIRONMENT=production
VITE_KAILY_SURFACE_CLIENT=web
```

Do not put the real CAT token in source files.

## Run

```bash
npm install
npm run dev
```

Open the chat button in the bottom-right and ask for groceries, essentials, offers, or product details.

## Checks

```bash
npm run build
npm run lint
```
