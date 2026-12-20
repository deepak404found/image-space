declare module 'heic-convert' {
  interface Options {
    buffer: Buffer | ArrayBuffer;
    format: 'JPEG' | 'PNG';
    quality?: number;
  }
  export default function convert(options: Options): Promise<ArrayBuffer>;
}
