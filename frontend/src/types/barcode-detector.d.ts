/** API quét mã vạch gốc của trình duyệt (Chrome Android có, Safari iOS chưa có) — khai báo tối thiểu. */
interface DetectedBarcode {
  readonly rawValue: string;
}

interface BarcodeDetectorInstance {
  detect(source: CanvasImageSource): Promise<DetectedBarcode[]>;
}

type BarcodeDetectorConstructor = new (options?: { formats?: string[] }) => BarcodeDetectorInstance;

interface Window {
  BarcodeDetector?: BarcodeDetectorConstructor;
}
