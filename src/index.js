import React from "react";
import { createRoot } from "react-dom/client";
import { ConfigProvider } from "antd";
import "@fontsource-variable/manrope";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource/barlow-condensed/800-italic.css";
import "@fontsource-variable/space-grotesk";
import "@fontsource/teko/700.css";
import "./vorza.css";
import "./shop.css";
import "@fontsource-variable/anybody/standard.css";
import "@fontsource/rajdhani/600.css";
import "@fontsource-variable/big-shoulders-display";
import "./motorsport.css";
import "./editorial.css";
import Store from "./Store";
createRoot(document.getElementById("root")).render(
  <ConfigProvider
    theme={{
      token: {
        colorPrimary: "#900026",
        fontFamily: "Manrope Variable, sans-serif",
        borderRadius: 5,
        controlHeight: 46,
        fontSize: 15,
      },
    }}
  >
    <Store />
  </ConfigProvider>,
);
