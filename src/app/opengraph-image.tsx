/**
 * Imagem Open Graph gerada no build (pré-visualização ao partilhar no WhatsApp/Facebook).
 */
import { ImageResponse } from "next/og";

export const alt = "Dabambi Consultoria — consultoria empresarial no Uíge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        backgroundColor: "#0A2A7A",
        color: "#E5E9F2",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: 20,
            backgroundColor: "#FDB105",
            color: "#0737B2",
            fontSize: 64,
            fontWeight: 800,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          D
        </div>
        <div style={{ fontSize: 56, fontWeight: 700 }}>Dabambi Consultoria</div>
      </div>
      <div style={{ marginTop: 40, fontSize: 36, color: "#F0B54A" }}>Consultoria empresarial no Uíge, Angola</div>
      <div style={{ marginTop: 16, fontSize: 28 }}>Marque reuniões e acompanhe os seus pedidos online.</div>
    </div>,
    size,
  );
}
