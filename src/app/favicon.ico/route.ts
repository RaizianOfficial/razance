import React from "react";
import { ImageResponse } from "next/og";

export function GET() {
  return new ImageResponse(
    React.createElement(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          backgroundColor: "#111315",
          borderRadius: "10px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        },
      },
      React.createElement(
        "svg",
        {
          width: 28,
          height: 28,
          viewBox: "0 0 28 28",
          fill: "none",
          xmlns: "http://www.w3.org/2000/svg",
        },
        React.createElement("rect", {
          x: 4,
          y: 18,
          width: 6,
          height: 6,
          rx: 1,
          fill: "#FFFFFF",
        }),
        React.createElement("rect", {
          x: 11,
          y: 11,
          width: 6,
          height: 13,
          rx: 1,
          fill: "#FFFFFF",
        }),
        React.createElement("rect", {
          x: 18,
          y: 4,
          width: 6,
          height: 20,
          rx: 1,
          fill: "#FFFFFF",
        })
      )
    ),
    {
      width: 48,
      height: 48,
    }
  );
}
