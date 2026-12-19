# Vorza | Interactive automotive parts storefront

A portfolio demo built with React, Ant Design, and Three.js. It pairs an interactive car and brake assembly with a browsable sample catalog, comparison tools, favorites, cart, and simulated checkout.

## Run locally

Use Node.js 24. From the project folder:

```sh
npm ci --legacy-peer-deps
npm start
```

Open the URL shown in the terminal. For a production build use `npm run build`, or download [the prebuilt Netlify ZIP](demo/Vorza-Netlify-Portfolio.zip), extract it, and upload the extracted folder using Netlify Drop. Use an HTTP server, not a direct file link.

## Demo boundaries

The catalog is a local JSON fixture. Prices, stock and checkout are demonstrations. No real payments, fulfillment, logins, private administration, original customer data or production backend are included. Use fictional details only. The 3D model and parts visuals do not establish fitment. WebGL availability affects the 3D view; rendered alternatives are included.

## Credits

See [3D asset credits](public/gt-credits.txt) and [font licenses](public/font-licenses.txt). This project is independent and is not endorsed by the vehicle manufacturers.
