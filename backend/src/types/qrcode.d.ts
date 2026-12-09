declare module "qrcode" {
  export interface QRCodeToBufferOptions {
    width?: number;
    margin?: number;
    errorCorrectionLevel?: "L" | "M" | "Q" | "H";
    color?: {
      dark?: string;
      light?: string;
    };
  }

  export function toBuffer(
    text: string,
    options?: QRCodeToBufferOptions
  ): Promise<Buffer>;
}
