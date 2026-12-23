import { ImageResponse } from "next/og";
import { ICON_SIZES } from "@/lib/constants";

type IconProps = {
  id: Promise<number | string>;
};

export function generateImageMetadata() {
  return ICON_SIZES.map((size) => ({
    id: String(size),
    size: { width: size, height: size },
    contentType: "image/png",
  }));
}

/**
 * Generated app icons, served at /icon/<size>. Replace with your own branding.
 * See: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/app-icons
 */
export default async function Icon({ id }: IconProps) {
  const size = Number(await id);
  return new ImageResponse(
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#171717",
        borderRadius: size * 0.1875,
        color: "#ffffff",
        fontSize: size * 0.5625,
        fontWeight: 700,
        fontFamily: "sans-serif",
      }}
    >
      N
    </div>,
    { width: size, height: size },
  );
}
