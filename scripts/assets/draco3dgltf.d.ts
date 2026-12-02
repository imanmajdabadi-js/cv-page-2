declare module 'draco3dgltf' {
  const draco3d: {
    createDecoderModule(options?: object): Promise<object>;
    createEncoderModule(options?: object): Promise<object>;
  };
  export default draco3d;
}
