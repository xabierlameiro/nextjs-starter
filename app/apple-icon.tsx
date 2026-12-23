import { ImageResponse } from "next/og";

// Edge runtime initialises ImageResponse faster.

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/**
 * Apple touch icon (180×180). Replace with your own branding.
 * See: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/app-icons
 */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: 180,
        height: 180,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#171717",
        borderRadius: 40,
        color: "#ffffff",
        fontSize: 90,
        fontWeight: 700,
        fontFamily: "sans-serif",
      }}
    >
      N
    </div>,
    size,
  );
}
