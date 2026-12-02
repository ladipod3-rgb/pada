import { ImageResponse } from "next/og";
import { adireCloth } from "@/lib/adire";
import { site } from "@/lib/site";

export const alt = `${site.name}: ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function swatch() {
  const { main, filler } = adireCloth("og", "keys");
  const cell = (d: string, x: number, y: number) =>
    `<path d="${d}" transform="translate(${x} ${y})"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#1f2f9c"/><path d="M0 0h200M0 100h200M0 0v200M100 0v200" stroke="#9babf2" stroke-width="2.5"/><g fill="none" stroke="#e6ebff" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">${cell(main, 0, 0)}${cell(main, 100, 100)}${cell(filler, 100, 0)}${cell(filler, 0, 100)}</g></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export default function OpenGraphImage() {
  const cloth = swatch();
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: "#111a5c",
        color: "#fff",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          width: 800,
          padding: 72,
        }}
      >
        <div style={{ display: "flex", fontSize: 44, color: "#ffc531" }}>{site.name}</div>
        <div
          style={{
            display: "flex",
            marginTop: 20,
            fontSize: 88,
            lineHeight: 1.05,
            letterSpacing: -3,
          }}
        >
          Lost it in Ife? Someone has seen it.
        </div>
        <div style={{ display: "flex", marginTop: 32, fontSize: 34, color: "#c9d3ff" }}>
          {site.tagline}
        </div>
      </div>
      <div
        style={{ display: "flex", flexWrap: "wrap", width: 400, height: 630, overflow: "hidden" }}
      >
        {Array.from({ length: 8 }, (_, index) => (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- rendered by Satori
          <img key={index} src={cloth} width={200} height={200} />
        ))}
      </div>
    </div>,
    size,
  );
}
