import { ImageResponse } from "next/og";

export const size = {
  width: 192,
  height: 192,
};
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        alignItems: "center",
        background: "#0b7a55",
        borderRadius: "40px",
        color: "#f7f7f4",
        display: "flex",
        fontFamily: "Arial, Helvetica, sans-serif",
        fontSize: "92px",
        fontWeight: 800,
        height: "100%",
        justifyContent: "center",
        letterSpacing: "-0.04em",
        width: "100%",
      }}
    >
      NA
    </div>,
    size,
  );
}
